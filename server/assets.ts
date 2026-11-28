"use server";

import { isAddress } from "@solana/kit";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_WHATS_NEW_LENGTH,
} from "@/components/assets/models";
import { isValidPrice } from "@/components/assets/utils";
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
      "version, title, document_type, language, whats_new, price_usd, mint_tx_signature, proposal_tx_signature, created_at",
    )
    .eq("collection_id", collectionId);
  if (error) throw new Error("Could not get the assets");
  return data;
};

// The versions of a team collection that are not minted yet, with who approved
// each one. Oldest first
export const getPendingAssetListByCollection = async (collectionId: string) => {
  const { data, error } = await supabase
    .from("assets")
    .select(
      "id, version, title, whats_new, transaction_index, created_at, asset_approvals(user_id)",
    )
    .eq("collection_id", collectionId)
    .is("mint_tx_signature", null)
    .order("created_at");
  if (error) throw new Error("Could not get the pending versions");
  return data.map(({ asset_approvals, ...asset }) => ({
    ...asset,
    approvedUserIdList: asset_approvals.map((a) => a.user_id),
  }));
};

// A member of the team approved the proposal of a version: stores the signature
// of the approval transaction
export const saveAssetApproval = async ({
  assetId,
  walletAddress,
  txSignature,
}: {
  assetId: string;
  walletAddress: string;
  txSignature: string;
}) => {
  if (!assetId.trim() || !txSignature.trim()) {
    throw new Error("Invalid approval");
  }
  if (!isAddress(walletAddress)) throw new Error("Invalid wallet");

  const { data: user, error: userError } = await supabase
    .from("users")
    .select("id")
    .eq("wallet_address", walletAddress)
    .maybeSingle();
  if (userError || !user) throw new Error("Could not save the approval");

  // Only a member of the collection of that version can approve it
  const { data: asset, error: assetError } = await supabase
    .from("assets")
    .select("collection_id, mint_tx_signature")
    .eq("id", assetId)
    .maybeSingle();
  if (assetError || !asset) throw new Error("Could not save the approval");
  if (asset.mint_tx_signature) throw new Error("This version is minted");

  const { data: member, error: memberError } = await supabase
    .from("collection_members")
    .select("user_id")
    .eq("collection_id", asset.collection_id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (memberError) throw new Error("Could not save the approval");
  if (!member) throw new Error("Only a member of the team can approve");

  const { error } = await supabase.from("asset_approvals").insert({
    asset_id: assetId,
    user_id: user.id,
    tx_signature: txSignature,
  });
  if (error) {
    // 23505: this member already approved it
    if (error.code === "23505") throw new Error("You already approved it");
    throw new Error("Could not save the approval");
  }
};

// The creator executed the proposal of a version: stores the signature of the
// transaction that minted it
export const saveAssetMint = async ({
  assetId,
  walletAddress,
  mintTxSignature,
}: {
  assetId: string;
  walletAddress: string;
  mintTxSignature: string;
}) => {
  if (!assetId.trim() || !mintTxSignature.trim()) {
    throw new Error("Invalid mint");
  }
  if (!isAddress(walletAddress)) throw new Error("Invalid wallet");

  const { data: user, error: userError } = await supabase
    .from("users")
    .select("id")
    .eq("wallet_address", walletAddress)
    .maybeSingle();
  if (userError || !user) throw new Error("Could not save the mint");

  const { data: asset, error: assetError } = await supabase
    .from("assets")
    .select("collection_id, mint_tx_signature, asset_approvals(user_id)")
    .eq("id", assetId)
    .maybeSingle();
  if (assetError || !asset) throw new Error("Could not save the mint");
  if (asset.mint_tx_signature) throw new Error("This version is minted");

  // Only the creator executes, once every member approved
  const { data: memberList, error: memberError } = await supabase
    .from("collection_members")
    .select("user_id, is_creator")
    .eq("collection_id", asset.collection_id);
  if (memberError) throw new Error("Could not save the mint");
  if (!memberList.some((m) => m.is_creator && m.user_id === user.id)) {
    throw new Error("Only the creator can execute");
  }
  if (asset.asset_approvals.length < memberList.length) {
    throw new Error("Every member must approve first");
  }

  const { error } = await supabase
    .from("assets")
    .update({ mint_tx_signature: mintTxSignature })
    .eq("id", assetId);
  if (error) throw new Error("Could not save the mint");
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
  price: string; // USD, only used by a major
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
  input: AssetInput & {
    proposalTxSignature: string;
    transactionIndex: number;
    proposalPda: string;
  },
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
  price,
  fileUri,
  metadataUri,
  nftAddress,
  mintTxSignature,
  proposalTxSignature,
  transactionIndex,
  proposalPda,
}: AssetInput & {
  mode: CollectionMode;
  mintTxSignature?: string; // solo
  proposalTxSignature?: string; // team
  transactionIndex?: number; // team
  proposalPda?: string; // team
}) => {
  title = title.trim();
  description = description.trim();
  whatsNew = whatsNew.trim();
  // Only a major (v1.0, v2.0...) has a price; a minor is a free update of it
  const isMajor = version.endsWith(".0");
  if (
    (isMajor && !isValidPrice(price.trim())) ||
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
        transactionIndex! < 1 ||
        !proposalPda?.trim())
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
    price_usd: isMajor ? Number(price) : null,
    file_uri: fileUri,
    metadata_uri: metadataUri,
    nft_address: nftAddress,
    mint_tx_signature: mintTxSignature ?? null,
    proposal_tx_signature: proposalTxSignature ?? null,
    transaction_index: transactionIndex ?? null,
    proposal_pda: proposalPda ?? null,
  });
  if (error) {
    // 23505: this version (or its mint) is already stored
    if (error.code === "23505") throw new Error("This version already exists");
    throw new Error("Could not save the version");
  }
};
