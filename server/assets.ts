"use server";

import { isAddress } from "@solana/kit";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_WHATS_NEW_LENGTH,
} from "@/components/assets/models";
import { getNextVersion } from "@/components/assets/version";
import { Constants } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";
import type { AssetDocumentType, AssetLanguage } from "./models/assets";
import type { CollectionMode } from "./models/collections";

// Every asset (version) of a collection. Empty while nothing was published
export const getAssetListByCollection = async (collectionId: string) => {
  const { data, error } = await supabase
    .from("assets")
    .select(
      "version, title, document_type, language, whats_new, mint_tx_signature, proposal_tx_signature, created_at",
    )
    .eq("collection_id", collectionId);
  if (error) throw new Error("Could not get the assets");
  return data;
};

type AssetInput = {
  collectionId: string;
  creatorWallet: string;
  version: string;
  title: string;
  description: string;
  documentType: AssetDocumentType;
  language: AssetLanguage;
  whatsNew: string;
  fileUri: string; // the PDF in Pinata
  metadataUri: string; // the NFT's JSON, the on-chain uri
  nftAddress: string;
};

// Stores a version of a solo collection after it was minted
export const saveSoloAsset = async (
  input: AssetInput & { mintTxSignature: string },
) => saveAsset({ ...input, mode: "solo" });

// Stores a version of a team collection once its proposal was created. The
// asset is minted later, when the proposal is executed
export const saveTeamAsset = async (
  input: AssetInput & { proposalTxSignature: string; transactionIndex: number },
) => saveAsset({ ...input, mode: "team" });

// Only the creator of the collection can add a version
const saveAsset = async ({
  mode,
  collectionId,
  creatorWallet,
  version,
  title,
  description,
  documentType,
  language,
  whatsNew,
  fileUri,
  metadataUri,
  nftAddress,
  mintTxSignature,
  proposalTxSignature,
  transactionIndex,
}: AssetInput & {
  mode: CollectionMode;
  mintTxSignature?: string; // solo
  proposalTxSignature?: string; // team
  transactionIndex?: number; // team
}) => {
  title = title.trim();
  description = description.trim();
  whatsNew = whatsNew.trim();
  if (
    !title ||
    title.length > MAX_TITLE_LENGTH ||
    !description ||
    description.length > MAX_DESCRIPTION_LENGTH ||
    whatsNew.length > MAX_WHATS_NEW_LENGTH ||
    !Constants.public.Enums.asset_document_type.includes(documentType) ||
    !Constants.public.Enums.asset_language.includes(language) ||
    !fileUri.trim() ||
    !metadataUri.trim() ||
    (mode === "solo"
      ? !mintTxSignature?.trim()
      : !proposalTxSignature?.trim() ||
        !Number.isInteger(transactionIndex) ||
        transactionIndex! < 1)
  ) {
    throw new Error("Invalid version");
  }
  if (!isAddress(creatorWallet) || !isAddress(nftAddress)) {
    throw new Error("Invalid wallet");
  }

  const { data: user, error: userError } = await supabase
    .from("users")
    .select("id")
    .eq("wallet_address", creatorWallet)
    .maybeSingle();
  if (userError || !user) throw new Error("Could not save the version");

  // The user must be the creator of this collection, and its mode must match
  const { data: member, error: memberError } = await supabase
    .from("collection_members")
    .select("collections(mode)")
    .eq("collection_id", collectionId)
    .eq("user_id", user.id)
    .eq("is_creator", true)
    .maybeSingle();
  if (memberError) throw new Error("Could not save the version");
  if (member?.collections?.mode !== mode) {
    throw new Error(
      `Only the creator of a ${mode} collection can add versions`,
    );
  }

  // The version must be the next major or minor of what is already published
  const next = getNextVersion(
    (await getAssetListByCollection(collectionId)).map((a) => a.version),
  );
  if (version !== next.major && version !== next.minor) {
    throw new Error(`The next version is ${next.major}`);
  }

  const { error } = await supabase.from("assets").insert({
    collection_id: collectionId,
    version,
    title,
    description,
    document_type: documentType,
    language,
    whats_new: whatsNew || null,
    file_uri: fileUri,
    metadata_uri: metadataUri,
    nft_address: nftAddress,
    mint_tx_signature: mintTxSignature ?? null,
    proposal_tx_signature: proposalTxSignature ?? null,
    transaction_index: transactionIndex ?? null,
  });
  if (error) {
    // 23505: this version (or its mint) is already stored
    if (error.code === "23505") throw new Error("This version already exists");
    throw new Error("Could not save the version");
  }
};
