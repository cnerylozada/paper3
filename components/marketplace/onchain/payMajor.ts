import {
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createNoopSigner,
  createTransactionMessage,
  getBase58Decoder,
  getTransactionEncoder,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from "@solana/kit";
import {
  findAssociatedTokenPda,
  getTransferCheckedInstruction,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token";
import type {
  SignAndSendTransaction,
  Wallet,
} from "@/components/commons/models";
import type { AppClient } from "@/lib/solana";

// Enough for the transaction fee
const MIN_LAMPORTS = BigInt(10_000);

// What the 402 asks for (one entry of `accepts`)
export type PaymentRequirement = {
  scheme: string;
  network: string;
  maxAmountRequired: string; // base units
  asset: string; // the USDC mint
  payTo: string; // the collection's vault (a USDC token account)
};

// The buyer sends `amount` USDC from their account to the vault. Returns the
// signature, which goes back to the server in X-PAYMENT. The buyer pays the
// fee, so the wallet needs a little devnet SOL
export const payMajor = async ({
  client,
  wallet,
  signAndSendTransaction,
  requirement,
}: {
  client: AppClient; // from useClient<AppClient>()
  wallet: Wallet; // the Privy wallet, from useWalletAddress()
  signAndSendTransaction: SignAndSendTransaction; // from useSignAndSendTransaction()
  requirement: PaymentRequirement;
}) => {
  const buyer = address(wallet.address);
  const mint = address(requirement.asset);
  const [source] = await findAssociatedTokenPda({
    owner: buyer,
    mint,
    tokenProgram: TOKEN_PROGRAM_ADDRESS,
  });

  // Privy's popup only says "Something went wrong": say what is missing
  const amount = BigInt(requirement.maxAmountRequired);
  const account = await client.token.accounts.token.fetchMaybe(source);
  if (!account.exists || account.data.amount < amount) {
    throw new Error(
      `You need ${Number(amount) / 1_000_000} USDC (devnet) in your wallet`,
    );
  }
  const { value: lamports } = await client.rpc.getBalance(buyer).send();
  if (lamports < MIN_LAMPORTS) {
    throw new Error("You need a little devnet SOL in your wallet for the fee");
  }

  const transferIx = getTransferCheckedInstruction({
    source,
    mint,
    destination: address(requirement.payTo),
    authority: createNoopSigner(buyer), // Privy signs it when sending
    amount,
    decimals: 6,
  });

  const { value: latestBlockhash } = await client.rpc
    .getLatestBlockhash()
    .send();

  const tx = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageFeePayer(buyer, tx),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) => appendTransactionMessageInstructions([transferIx], tx),
    (tx) => compileTransaction(tx),
    (tx) => new Uint8Array(getTransactionEncoder().encode(tx)),
  );

  const result = await signAndSendTransaction({
    transaction: tx,
    wallet,
    chain: "solana:devnet",
  });

  return getBase58Decoder().decode(result.signature);
};
