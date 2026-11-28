import {
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createTransactionMessage,
  getBase58Decoder,
  getTransactionEncoder,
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
import { buildMintAssetIx } from "./metaplex";

// Opens a proposal to mint an asset inside the team's collection. Nothing is
// minted until the members approve it and the creator executes it. Vault 0
// owns the collection, pays and holds every asset
export const createAssetProposal = async ({
  client,
  wallet,
  signAndSendTransaction,
  multisigPda,
  collection,
  name,
  uri,
}: {
  client: AppClient; // from useClient<AppClient>()
  wallet: Wallet; // the Privy wallet, from useWalletAddress()
  signAndSendTransaction: SignAndSendTransaction; // from useSignAndSendTransaction()
  multisigPda: string;
  collection: string; // address of the collection
  name: string;
  uri: string;
}) => {
  const creator = address(wallet.address);
  const squad = address(multisigPda);

  const [vaultPda] = await multisig.getVaultPda({
    multisigPda: squad,
    index: 0,
  });

  // Each new vault transaction uses the next index
  const { data: squadData } = await multisig.accounts.fetchMultisig(
    client.rpc,
    squad,
  );
  const transactionIndex = squadData.transactionIndex + BigInt(1);

  // The asset's address is the vault transaction's first ephemeral signer, so
  // it is known before the asset exists
  const [transactionPda] = await multisig.getTransactionPda({
    multisigPda: squad,
    index: transactionIndex,
  });
  const [asset] = await multisig.getEphemeralSignerPda({
    transactionPda,
    ephemeralSignerIndex: 0,
  });

  // Stores the mint on-chain as a vault transaction
  const vaultTransactionIx = await multisig.instructions.vaultTransactionCreate(
    {
      multisigPda: squad,
      transactionIndex,
      creator, // an address: Privy signs it when sending
      vaultIndex: 0,
      ephemeralSigners: 1,
      transactionMessage: {
        payerKey: vaultPda,
        instructions: [
          buildMintAssetIx({
            vault: vaultPda,
            asset,
            collection,
            name,
            uri,
          }),
        ],
      },
    },
  );

  // Opens the vote for that vault transaction
  const proposalIx = await multisig.instructions.proposalCreate({
    multisigPda: squad,
    transactionIndex,
    creator,
  });

  const [proposalPda] = await multisig.getProposalPda({
    multisigPda: squad,
    transactionIndex,
  });

  const { value: latestBlockhash } = await client.rpc
    .getLatestBlockhash()
    .send();

  const tx = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageFeePayer(creator, tx),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) =>
      appendTransactionMessageInstructions(
        [vaultTransactionIx, proposalIx],
        tx,
      ),
    (tx) => compileTransaction(tx),
    (tx) => new Uint8Array(getTransactionEncoder().encode(tx)),
  );

  const result = await signAndSendTransaction({
    transaction: tx,
    wallet,
    chain: "solana:devnet",
  });

  return {
    signature: getBase58Decoder().decode(result.signature),
    transactionIndex: Number(transactionIndex),
    asset: asset.toString(),
    proposalPda: proposalPda.toString(),
  };
};
