import { address } from "@solana/kit";

// Circle's devnet USDC: what the pots hold and the Pollar sandbox buys
export const USDC_MINT = address(
  "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
);

// Pollar sandbox sells 3.70 to 370 PEN per order, at 1 USDC = 3.7 PEN
export const MIN_CASH_OUT_USDC = 1;
export const MAX_CASH_OUT_USDC = 100;

// Longest value of a bank field (name, account number)
export const MAX_PAYEE_LENGTH = 100;

// When the order has no nextPollAfter yet
export const POLL_FALLBACK_MS = 3000;

export const FINAL_STATE_LIST = ["completed", "failed", "refunded"];

export const STATE_LABEL: Record<string, string> = {
  created: "Order created",
  awaiting_payment: "Waiting for your USDC",
  processing: "Processing",
  settling_onchain: "Settling on Solana",
  completed: "Soles sent to your bank",
  failed: "Failed",
  refunded: "Refunded",
};
