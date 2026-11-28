import { publicKey, type WrappedInstruction } from "@metaplex-foundation/umi";
import {
  address,
  createNoopSigner,
  isSignerRole,
  isWritableRole,
} from "@solana/kit";
import { Mode } from "@/lib/programs/paper3_split/generated";
import type { AppClient } from "@/lib/solana";

// Circle's devnet USDC: the token buyers pay in, 6 decimals
const USDC_MINT = address("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");

// The pot's seed is the collection's Supabase id as its 16 bytes
const uuidToBytes = (id: string) =>
  Uint8Array.from(id.replaceAll("-", "").match(/../g)!, (byte) =>
    parseInt(byte, 16),
  );

// The instruction that creates the collection's revenue pot (paper3_split)
// and its USDC vault. It is a Kit instruction turned into a Umi one, so it can
// join the Metaplex mint in a single transaction. The creator signs (Privy).
// `vault` is the address to store: buyers pay into it
export const getCreatePotInstruction = async ({
  client,
  creator,
  collectionId,
  members,
}: {
  client: AppClient; // from useClient<AppClient>()
  creator: string; // the connected wallet
  collectionId: string; // the Supabase id of the collection
  members: string[]; // every member's wallet, the creator included
}) => {
  const { accounts, data, programAddress } =
    await client.paper3Split.instructions.createPot({
      creator: createNoopSigner(address(creator)), // Privy signs it
      mint: USDC_MINT,
      collection: uuidToBytes(collectionId),
      mode: members.length === 1 ? Mode.Solo : Mode.Team,
      members: members.map(address),
    });

  const instruction: WrappedInstruction = {
    instruction: {
      programId: publicKey(programAddress),
      keys: accounts.map((account) => ({
        pubkey: publicKey(account.address),
        isSigner: isSignerRole(account.role),
        isWritable: isWritableRole(account.role),
      })),
      data: new Uint8Array(data),
    },
    signers: [], // the creator is the wallet: Privy signs it
    bytesCreatedOnChain: 0,
  };

  // The accounts are: creator, pot, mint, vault, ...
  return { instruction, vault: accounts[3].address };
};
