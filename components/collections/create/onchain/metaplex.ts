import { createCollection, mplCore } from "@metaplex-foundation/mpl-core";
import {
  createNoopSigner,
  generateSigner,
  publicKey,
  signerIdentity,
  type WrappedInstruction,
} from "@metaplex-foundation/umi";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { getBase58Decoder } from "@solana/kit";
import type {
  SignAndSendTransaction,
  Wallet,
} from "@/components/commons/models";

// Mints a Metaplex Core collection. The wallet is its update authority unless
// `updateAuthority` is given (a team collection: the squad's vault).
// `name` must match the `name` of the metadata JSON that `uri` points to
export const mintCollection = async ({
  wallet,
  signAndSendTransaction,
  name,
  uri,
  updateAuthority,
  extraInstruction,
}: {
  wallet: Wallet; // the Privy wallet, from useWalletAddress()
  signAndSendTransaction: SignAndSendTransaction; // from useSignAndSendTransaction()
  name: string;
  uri: string;
  updateAuthority?: string;
  extraInstruction?: WrappedInstruction; // runs in the same transaction
}) => {
  // The wallet is the identity (fee payer and collection authority) as a
  // no-op signer: it adds no signature here, Privy signs it when sending
  const umi = createUmi("https://api.devnet.solana.com")
    .use(mplCore())
    .use(signerIdentity(createNoopSigner(publicKey(wallet.address))));

  // The collection is a new account, so it needs its own keypair
  const collectionSigner = generateSigner(umi);

  let builder = createCollection(umi, {
    collection: collectionSigner,
    name,
    uri,
    updateAuthority: updateAuthority ? publicKey(updateAuthority) : undefined,
  });
  if (extraInstruction) builder = builder.add(extraInstruction);
  const collectionTx = await builder.buildAndSign(umi); // signs with the collection keypair only

  // Privy adds the wallet signature and sends the transaction
  const collectionTxResult = await signAndSendTransaction({
    transaction: umi.transactions.serialize(collectionTx),
    wallet,
    chain: "solana:devnet",
  });

  return {
    signature: getBase58Decoder().decode(collectionTxResult.signature),
    collection: collectionSigner.publicKey.toString(),
  };
};
