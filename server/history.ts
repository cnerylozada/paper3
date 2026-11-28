"use server";

import { supabase } from "@/lib/supabase";
import { getCollectionByMember } from "./collections";

// The hash of the paper is an attribute of the public JSON the NFT points to
const getDocHash = async (metadataUri: string) => {
  try {
    const json = await (await fetch(metadataUri)).json();
    const hash = json.attributes?.find(
      (a: { trait_type: string }) => a.trait_type === "Document Hash (SHA-256)",
    );
    return typeof hash?.value === "string" ? hash.value : null;
  } catch {
    return null;
  }
};

// a***@uni.edu.pe: the full email never leaves the server
const maskEmail = (email: string | null) => {
  if (!email) return null;
  const [user, domain] = email.split("@");
  return `${user[0]}***@${domain}`;
};

// Everything the provenance record needs: the collection, its authors and its
// minted versions, oldest first, with who approved each one (team). Only a
// member of the collection can read it
export const getCollectionHistory = async ({
  userId,
  collectionId,
}: {
  userId: string;
  collectionId: string;
}) => {
  const collection = await getCollectionByMember(userId, collectionId);
  if (!collection) throw new Error("Collection not found");

  const { data: members, error: membersError } = await supabase
    .from("collection_members")
    .select("is_creator, users(id, wallet_address, name, email)")
    .eq("collection_id", collectionId);
  if (membersError) throw new Error("Could not get the history");
  // The creator goes first
  const authorList = members
    .flatMap(({ is_creator, users }) =>
      users
        ? [
            {
              userId: users.id,
              walletAddress: users.wallet_address,
              name: users.name,
              email: maskEmail(users.email),
              isCreator: is_creator,
            },
          ]
        : [],
    )
    .sort((a, b) => Number(b.isCreator) - Number(a.isCreator));

  const { data, error } = await supabase
    .from("assets")
    .select(
      "version, title, document_type, language, whats_new, nft_address, metadata_uri, mint_tx_signature, proposal_tx_signature, proposal_pda, transaction_index, created_at, asset_approvals(tx_signature, created_at, user_id)",
    )
    .eq("collection_id", collectionId)
    .not("mint_tx_signature", "is", null)
    .order("created_at");
  if (error) throw new Error("Could not get the history");

  const assetList = await Promise.all(
    data.map(async ({ asset_approvals, mint_tx_signature, ...asset }) => ({
      ...asset,
      mintTxSignature: mint_tx_signature!,
      docHash: await getDocHash(asset.metadata_uri),
      approvalList: asset_approvals
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((a) => ({ userId: a.user_id, txSignature: a.tx_signature })),
    })),
  );

  return {
    collection: {
      name: collection.name,
      mode: collection.mode,
      field: collection.field,
      nft_address: collection.nft_address,
      tx_signature: collection.tx_signature,
      multisig_pda: collection.multisig_pda,
    },
    authorList,
    assetList,
  };
};

export type CollectionHistory = Awaited<
  ReturnType<typeof getCollectionHistory>
>;
