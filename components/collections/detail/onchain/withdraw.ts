import {
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createNoopSigner,
  createTransactionMessage,
  getAddressEncoder,
  getBase58Decoder,
  getProgramDerivedAddress,
  getTransactionEncoder,
  getU64Encoder,
  getUtf8Encoder,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from "@solana/kit";
import {
  findAssociatedTokenPda,
  getCreateAssociatedTokenIdempotentInstructionAsync,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token";
import type {
  SignAndSendTransaction,
  Wallet,
} from "@/components/commons/models";
import { PAPER3_SPLIT_PROGRAM_ADDRESS } from "@/lib/programs/paper3_split/generated";
import type { AppClient } from "@/lib/solana";

// The member takes their share of the pot's vault (paper3_split `withdraw`)
// into their own USDC account. The program decides the amount. Returns the
// signature. The member pays the rent of the Withdrawal record, so the wallet
// needs a little devnet SOL
export const withdrawMyShare = async ({
  client,
  wallet,
  signAndSendTransaction,
  pot,
}: {
  client: AppClient; // from useClient<AppClient>()
  wallet: Wallet; // the Privy wallet, from useWalletAddress()
  signAndSendTransaction: SignAndSendTransaction; // from useSignAndSendTransaction()
  pot: string;
}) => {
  const member = address(wallet.address);
  const signer = createNoopSigner(member); // Privy signs it when sending
  const potAddress = address(pot);

  const { mint, withdrawalCount } = (
    await client.paper3Split.accounts.pot.fetch(potAddress)
  ).data;

  const [destination] = await findAssociatedTokenPda({
    owner: member,
    mint,
    tokenProgram: TOKEN_PROGRAM_ADDRESS,
  });

  // One record per withdrawal: seeds "withdrawal", the pot and its count
  const [withdrawal] = await getProgramDerivedAddress({
    programAddress: PAPER3_SPLIT_PROGRAM_ADDRESS,
    seeds: [
      getUtf8Encoder().encode("withdrawal"),
      getAddressEncoder().encode(potAddress),
      getU64Encoder().encode(withdrawalCount),
    ],
  });

  // The program doesn't create the member's USDC account: do it if missing
  const createAccountIx =
    await getCreateAssociatedTokenIdempotentInstructionAsync({
      payer: signer,
      owner: member,
      mint,
    });
  const withdrawIx = await client.paper3Split.instructions.withdraw({
    member: signer,
    pot: potAddress,
    mint,
    destination,
    withdrawal,
  });

  const { value: latestBlockhash } = await client.rpc
    .getLatestBlockhash()
    .send();

  const tx = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageFeePayer(member, tx),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) =>
      appendTransactionMessageInstructions([createAccountIx, withdrawIx], tx),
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
