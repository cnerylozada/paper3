import { createV2, mplCore } from "@metaplex-foundation/mpl-core";
import {
  createNoopSigner,
  publicKey,
  signerIdentity,
} from "@metaplex-foundation/umi";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { address, type Instruction } from "@solana/kit";

// The instruction that mints a Core asset inside a collection, as a Kit
// instruction: the squad's vault runs it when the proposal is executed, so
// the vault is the payer and the collection's update authority, and the asset
// is a signer the vault derives (an ephemeral signer).
// `name` must match the `name` of the metadata JSON that `uri` points to
export const buildMintAssetIx = ({
  vault,
  asset,
  collection,
  name,
  uri,
}: {
  vault: string; // the squad's vault PDA
  asset: string; // the ephemeral signer PDA of the vault transaction
  collection: string; // address of the collection
  name: string;
  uri: string;
}): Instruction => {
  const umi = createUmi("https://api.devnet.solana.com")
    .use(mplCore())
    .use(signerIdentity(createNoopSigner(publicKey(vault))));

  const [ix] = createV2(umi, {
    asset: createNoopSigner(publicKey(asset)),
    collection: publicKey(collection),
    owner: publicKey(vault), // vault 0 holds every NFT of the team
    name,
    uri,
  }).getInstructions();

  return {
    programAddress: address(ix.programId),
    accounts: ix.keys.map((key) => ({
      address: address(key.pubkey),
      // AccountRole is a bit flag: 1 is writable, 2 is signer
      role: (key.isSigner ? 2 : 0) | (key.isWritable ? 1 : 0),
    })),
    data: ix.data,
  };
};
