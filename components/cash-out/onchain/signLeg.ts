import {
  getBase16Decoder,
  getBase16Encoder,
  getBase64Decoder,
  getBase64Encoder,
} from "@solana/kit";
import type { SignTransaction, Wallet } from "@/components/commons/models";
import type { Order } from "@/server/pollar";

// A SIGNATURE action of a Pollar order: the student signs the transaction as
// is, without sending it (Pollar adds its fee payer and sends it). Sign within
// about a minute.
//
// The payload comes in the format of its encoding, and the signed transaction
// goes back in the same one (Pollar accepts hex and base64):
// - solana-v0-json (the sandbox's USDC transfer): JSON with
//   `unsignedTransaction` in hex
// - solana-cctp-json: JSON with `unsignedTransaction` in base64
// - solana-wire-base64: `value` is the transaction in base64
export const signLeg = async ({
  wallet,
  signTransaction,
  payload,
}: {
  wallet: Wallet; // the Privy wallet, from useWalletAddress()
  signTransaction: SignTransaction; // from useSignTransaction()
  payload: NonNullable<NonNullable<Order["pendingAction"]>["payload"]>;
}) => {
  const isHex = payload.encoding === "solana-v0-json";
  const isBase64 =
    payload.encoding === "solana-cctp-json" ||
    payload.encoding === "solana-wire-base64";
  if (!isHex && !isBase64) {
    throw new Error(`Can't sign a ${payload.encoding} payload`);
  }

  const unsigned =
    payload.encoding === "solana-wire-base64"
      ? payload.value
      : (JSON.parse(payload.value) as { unsignedTransaction?: string })
          .unsignedTransaction;
  if (!unsigned) throw new Error("No transaction to sign in this action");

  const { signedTransaction } = await signTransaction({
    transaction: new Uint8Array(
      (isHex ? getBase16Encoder() : getBase64Encoder()).encode(unsigned),
    ),
    wallet,
    chain: "solana:devnet",
    // Privy's popup simulates the transaction, which fails here: Pollar's
    // fee payer hasn't signed it. The student already confirmed by clicking
    // "Sign in my wallet" on the order screen
    options: { uiOptions: { showWalletUIs: false } },
  });

  return (isHex ? getBase16Decoder() : getBase64Decoder()).decode(
    signedTransaction,
  );
};
