import {
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createNoopSigner,
  createTransactionMessage,
  getBase58Decoder,
  getTransactionEncoder,
  lamports,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from "@solana/kit";
import * as multisig from "@sqds/multisig-kit";
import type {
  SignAndSendTransaction,
  Wallet,
} from "@/components/commons/models";
import type { AppClient } from "@/lib/solana";

// The wallet votes yes on the proposal of a version. Returns the signature of
// that approval, the proof of who agreed
export const approveProposal = async ({
  client,
  wallet,
  signAndSendTransaction,
  multisigPda,
  transactionIndex,
}: {
  client: AppClient; // from useClient<AppClient>()
  wallet: Wallet; // the Privy wallet, from useWalletAddress()
  signAndSendTransaction: SignAndSendTransaction; // from useSignAndSendTransaction()
  multisigPda: string;
  transactionIndex: number;
}) => {
  const member = address(wallet.address);

  const approveIx = await multisig.instructions.proposalApprove({
    multisigPda: address(multisigPda),
    transactionIndex: BigInt(transactionIndex),
    member, // an address: Privy signs it when sending
  });

  const { value: latestBlockhash } = await client.rpc
    .getLatestBlockhash()
    .send();

  const tx = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageFeePayer(member, tx),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) => appendTransactionMessageInstructions([approveIx], tx),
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

// The vault pays the rent of the new asset: the creator sends it 0.005 SOL
const ASSET_RENT = lamports(BigInt(5_000_000));

// The creator executes the approved vault transaction: the vault mints the
// asset. Returns the signature of the mint
export const executeProposal = async ({
  client,
  wallet,
  signAndSendTransaction,
  multisigPda,
  transactionIndex,
}: {
  client: AppClient; // from useClient<AppClient>()
  wallet: Wallet; // the Privy wallet, from useWalletAddress()
  signAndSendTransaction: SignAndSendTransaction; // from useSignAndSendTransaction()
  multisigPda: string;
  transactionIndex: number;
}) => {
  const member = address(wallet.address);

  const { instruction: executeIx } =
    await multisig.instructions.vaultTransactionExecute({
      rpc: client.rpc,
      multisigPda: address(multisigPda),
      transactionIndex: BigInt(transactionIndex),
      member, // an address: Privy signs it when sending
    });

  const [vaultPda] = await multisig.getVaultPda({
    multisigPda: address(multisigPda),
    index: 0,
  });
  const fundVaultIx = client.system.instructions.transferSol({
    source: createNoopSigner(member),
    destination: vaultPda,
    amount: ASSET_RENT,
  });

  const { value: latestBlockhash } = await client.rpc
    .getLatestBlockhash()
    .send();

  const tx = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageFeePayer(member, tx),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) => appendTransactionMessageInstructions([fundVaultIx, executeIx], tx),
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
