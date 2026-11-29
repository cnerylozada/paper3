import type {
  useSignAndSendTransaction,
  useSignTransaction,
} from "@privy-io/react-auth/solana";

// The Privy wallet, from useWalletAddress()
export type Wallet = Parameters<
  ReturnType<typeof useSignAndSendTransaction>["signAndSendTransaction"]
>[0]["wallet"];
export type SignAndSendTransaction = ReturnType<
  typeof useSignAndSendTransaction
>["signAndSendTransaction"];
export type SignTransaction = ReturnType<
  typeof useSignTransaction
>["signTransaction"];
