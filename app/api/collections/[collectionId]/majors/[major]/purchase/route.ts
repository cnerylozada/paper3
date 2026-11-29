import { address, createSolanaRpc, signature } from "@solana/kit";
import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// A very simple x402 (https://x402.org) to buy a major. The buyer reads its
// latest version for 60 days (the purchase points to the major, not a file).
// 1. No X-PAYMENT header: 402 with what to pay (USDC to the collection's vault)
// 2. The buyer's wallet sends that transfer and calls again with X-PAYMENT,
//    base64 JSON whose payload is the transaction signature
// 3. The transfer is checked on chain, then the purchase is saved
// Unlike the full "exact" scheme there is no facilitator: the buyer sends the
// transaction (and pays its fee) and we only verify it
const USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"; // Circle devnet
const NETWORK = "solana-devnet";
const rpc = createSolanaRpc("https://api.devnet.solana.com");

const error = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ collectionId: string; major: string }> },
) {
  const { collectionId, major: majorName } = await params;
  const major = Number(majorName.replace(/^v/, ""));
  // Known gap: the userId is trusted, as in the server actions
  const { userId } = await request.json().catch(() => ({}));
  if (!Number.isInteger(major) || major < 1 || typeof userId !== "string") {
    return error("Invalid request", 400);
  }

  const { data: buyer } = await supabase
    .from("users")
    .select("id, wallet_address")
    .eq("id", userId)
    .maybeSingle();
  if (!buyer) return error("Log in first", 401);

  // The price is the one of the major's .0 row, and it must be minted
  const { data: collection } = await supabase
    .from("collections")
    .select(
      "id, name, revenue_vault, assets(version, price_usd, mint_tx_signature)",
    )
    .eq("id", collectionId)
    .maybeSingle();
  const majorRow = collection?.assets.find(
    (a) => a.version === `v${major}.0` && a.mint_tx_signature,
  );
  if (!collection?.revenue_vault || !majorRow?.price_usd)
    return error("Not for sale", 404);
  const priceUsd = majorRow.price_usd;
  const amount = Math.round(priceUsd * 1_000_000); // USDC has 6 decimals

  // Never charge twice: an active purchase is returned as is
  const { data: active } = await supabase
    .from("purchases")
    .select("id")
    .eq("buyer_id", buyer.id)
    .eq("collection_id", collection.id)
    .eq("major", major)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (active) return NextResponse.json({ purchaseId: active.id });

  const header = request.headers.get("x-payment");
  if (!header) {
    return NextResponse.json(
      {
        x402Version: 1,
        error: "X-PAYMENT header is required",
        accepts: [
          {
            scheme: "exact",
            network: NETWORK,
            maxAmountRequired: String(amount),
            asset: USDC_MINT,
            payTo: collection.revenue_vault,
            resource: request.url,
            description: `${collection.name} · v${major} · 60 days`,
            mimeType: "application/json",
            maxTimeoutSeconds: 120,
          },
        ],
      },
      { status: 402 },
    );
  }

  let txSignature: string;
  try {
    const payment = JSON.parse(atob(header));
    txSignature = payment.payload.signature;
    signature(txSignature); // throws if it is not a signature
  } catch {
    return error("Invalid X-PAYMENT header", 400);
  }

  // The transaction can take a few seconds to be confirmed after it is sent
  let tx = null;
  for (let i = 0; i < 10 && !tx; i++) {
    tx = await rpc
      .getTransaction(signature(txSignature), {
        encoding: "jsonParsed",
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
      })
      .send();
    if (!tx) await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  if (!tx?.meta || tx.meta.err) {
    return error("Payment not found on Solana", 402);
  }
  const { preTokenBalances, postTokenBalances } = tx.meta;
  const vault = collection.revenue_vault;

  // The buyer signed it (fee payer), and the vault got at least the price
  const accountList = tx.transaction.message.accountKeys;
  const vaultIndex = accountList.findIndex(
    (account) => account.pubkey === address(vault),
  );
  const vaultAmount = (list: typeof preTokenBalances) =>
    Number(
      list?.find((b) => b.accountIndex === vaultIndex && b.mint === USDC_MINT)
        ?.uiTokenAmount.amount ?? 0,
    );
  const received =
    vaultAmount(postTokenBalances) - vaultAmount(preTokenBalances);
  if (accountList[0]?.pubkey !== buyer.wallet_address || received < amount) {
    return error("This transaction does not pay this major", 402);
  }

  // tx_signature is unique, so one transfer never unlocks twice
  const { data: purchase, error: insertError } = await supabase
    .from("purchases")
    .insert({
      buyer_id: buyer.id,
      collection_id: collection.id,
      major,
      paid_usd: received / 1_000_000,
      tx_signature: txSignature,
    })
    .select("id")
    .single();
  if (insertError) {
    return error(
      insertError.code === "23505"
        ? "This payment was already used"
        : "Paid, but the purchase could not be saved",
      insertError.code === "23505" ? 409 : 500,
    );
  }

  return NextResponse.json(
    { purchaseId: purchase.id },
    {
      headers: {
        "X-PAYMENT-RESPONSE": btoa(
          JSON.stringify({
            success: true,
            transaction: txSignature,
            network: NETWORK,
            payer: buyer.wallet_address,
          }),
        ),
      },
    },
  );
}
