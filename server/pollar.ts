"use server";

import { supabase } from "@/lib/supabase";

// Cash out with Pollar: USDC on Solana -> soles (PEN) to a Peruvian bank account.
// Official docs: https://docs.pollar.xyz/docs/sdk-reference/server-api (Ramps).
// The key decides the environment: sec_testnet_... is the Solana devnet sandbox
// (Pollar Sandbox provider, Circle's devnet USDC, simulated bank transfer).
// The student never logs in to Pollar: we name them with our users.id and link
// their Privy wallet as an EXTERNAL wallet, so each leg is a transaction they sign.
const BASE_URL = "https://server.api.pollar.xyz/v3";
const USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"; // Circle devnet

// Server actions hide thrown messages in production, so Pollar's reason (an
// amount out of range, a bad bank account) is returned instead
type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type RequiredField = {
  key: string;
  label: string;
  type: "text" | "email" | "tel" | "select";
  optional?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  pattern?: string;
};

export type Quote = {
  quoteId: string;
  expiresAt: string;
  amountIn: string; // USDC
  amountOut: string; // PEN
  etaSeconds: number;
  legs: { kind: string; requiredFields?: RequiredField[] }[];
};

export type OrderState =
  | "created"
  | "awaiting_payment"
  | "processing"
  | "settling_onchain"
  | "completed"
  | "failed"
  | "refunded";

export type Order = {
  id: string;
  state: OrderState;
  nextPollAfter: string | null; // null: it no longer moves on its own
  failure: { detail?: string; code?: string } | null;
  pendingAction: {
    kind: string; // SIGNATURE is the one the student acts on
    actionId?: string;
    legIndex?: number;
    payload?: { encoding: string; value: string };
    summary?: string;
    expiresAt?: string;
  } | null;
};

// Every answer is { content, code, success }; an error is { code, message?, rejected? }
const pollar = async <T>(
  userId: string,
  method: "GET" | "POST" | "PUT",
  path: string,
  body?: unknown,
): Promise<Result<T>> => {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "x-pollar-api-key": process.env.POLLAR_API_KEY!, // secret, server only
      "x-pollar-external-user-id": userId,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const json = await response.json().catch(() => null);
  if (json?.code === "SDK_RAMPS_ACTION_STALE") {
    // The signing window lapsed: Pollar already built a new transaction
    return {
      ok: false,
      error: "The signing window expired. Sign the new transaction.",
    };
  }
  if (!response.ok || !json?.success) {
    return {
      ok: false,
      error:
        json?.message ??
        json?.rejected?.[0]?.failure?.detail ??
        (json?.code === "SDK_RAMPS_NO_ROUTE"
          ? "Pollar has no route for USDC to PEN. In its dashboard, turn on Pollar Sandbox in Ramps and the External wallet signing mode."
          : json?.code) ??
        `Pollar answered ${response.status}`,
    };
  }
  return { ok: true, data: json.content as T };
};

const getWallet = async (userId: string) => {
  const { data } = await supabase
    .from("users")
    .select("wallet_address")
    .eq("id", userId)
    .maybeSingle();
  return data?.wallet_address ?? null;
};

// 1. Link the wallet (the same address again is a no-op) and quote: I send
// `amountUsdc` and get soles. The best quote comes first, valid 15 minutes.
// The bank details to ask for are in its legs' requiredFields
export const getCashOutQuote = async (
  userId: string,
  amountUsdc: string,
): Promise<Result<Quote>> => {
  if (!/^\d+(\.\d{1,6})?$/.test(amountUsdc))
    return { ok: false, error: "Invalid amount" };
  const wallet = await getWallet(userId);
  if (!wallet) return { ok: false, error: "User not found" };

  const linked = await pollar(
    userId,
    "PUT",
    "/ramps/customers/wallets/SOLANA",
    {
      address: wallet,
    },
  );
  if (!linked.ok) return linked;

  const quoted = await pollar<{
    quotes: Quote[];
    rejected: { failure?: { detail?: string } }[];
  }>(userId, "POST", "/ramps/quotes", {
    direction: "OFFRAMP",
    fiat: { currency: "PEN", rail: "BANK_TRANSFER", country: "PE" },
    asset: { code: "USDC", identifier: USDC_MINT, chain: "SOLANA" },
    amount: { value: amountUsdc, denomination: "in" },
  });
  if (!quoted.ok) return quoted;

  const [quote] = quoted.data.quotes;
  if (!quote) {
    return {
      ok: false,
      error:
        quoted.data.rejected[0]?.failure?.detail ?? "No route for this amount",
    };
  }
  return { ok: true, data: quote };
};

// 2. The order, with one value per requiredFields key (the payee)
export const createCashOutOrder = async (
  userId: string,
  quoteId: string,
  payee: Record<string, string>,
) => pollar<Order>(userId, "POST", "/ramps/orders", { quoteId, payee });

// 3. Read it again at nextPollAfter
export const getCashOutOrder = async (userId: string, orderId: string) =>
  pollar<Order>(userId, "GET", `/ramps/orders/${encodeURIComponent(orderId)}`);

// 4. The SIGNATURE action, signed by the student: the transaction signed as is
// (not sent), in base64. Pollar adds its fee payer and sends it
export const signCashOutLeg = async (
  userId: string,
  orderId: string,
  legIndex: number,
  actionId: string,
  signedPayload: string,
) =>
  pollar<Order>(
    userId,
    "POST",
    `/ramps/orders/${encodeURIComponent(orderId)}/legs/${legIndex}/signature`,
    { actionId, signedPayload },
  );
