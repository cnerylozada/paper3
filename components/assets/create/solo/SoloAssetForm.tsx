"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { useState } from "react";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { useWalletAddress } from "@/components/hooks";
import { explorerTxUrl } from "@/components/utils";
import { saveSoloAsset } from "@/server/assets";
import { uploadPdfHashSvg } from "@/server/pinata/assets/hashSvg";
import {
  getSoloCollectionGroupId,
  uploadSoloAssetPdf,
  uploadSoloAssetMetadata,
} from "@/server/pinata/assets/soloAsset";
import { buildSvg, hashFile, toHex } from "../../utils";
import { mintAssetInCollection } from "./onchain/metaplex";
import { AssetForm } from "../AssetForm";
import type { SoloAssetValues } from "../schemas";
import type { NextVersion } from "../../version";

// A new version (asset) of a solo collection: its details and the draft PDF
export const SoloAssetForm = ({
  collectionId,
  collectionName,
  collectionAddress,
  next,
}: {
  collectionId: string;
  collectionName: string;
  collectionAddress: string; // the Metaplex Core collection the asset joins
  next: NextVersion;
}) => {
  const { wallet, noWalletFallback } = useWalletAddress();
  const { signAndSendTransaction } = useSignAndSendTransaction();

  const [metadataUri, setMetadataUri] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [savedVersion, setSavedVersion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!wallet) return noWalletFallback;

  const onSubmit = async (
    {
      file,
      title,
      description,
      documentType,
      language,
      price,
      whatsNew,
    }: SoloAssetValues,
    version: string,
  ) => {
    const values = { title, description, documentType, language, whatsNew };
    setError(null);
    setMetadataUri(null);
    setSignature(null);
    setFileUri(null);
    setSavedVersion(null);
    try {
      const owner = wallet.address;
      // Every file of the version goes in the collection's group, named after
      // the version (v1.0-image.svg, v1.0-asset.json, v1.0-paper.pdf)
      const groupId = await getSoloCollectionGroupId({
        collectionName,
        owner,
      });

      // 1. The PDF's hash becomes an SVG, uploaded to Pinata
      const hash = await hashFile(file);
      const docHash = toHex(hash);
      const { url: image } = await uploadPdfHashSvg({
        svg: buildSvg(hash),
        docHash,
        owner,
        mode: "solo",
        groupId,
        version,
      });

      // 2. The JSON with the form's values and the SVG, its URL is the uri
      const { url: metadataUri } = await uploadSoloAssetMetadata({
        ...values,
        version,
        image,
        docHash,
        owner,
        groupId,
      });
      setMetadataUri(metadataUri);

      // 3. The asset is minted inside the collection
      const { signature, asset } = await mintAssetInCollection({
        wallet,
        signAndSendTransaction,
        collection: collectionAddress,
        name: values.title,
        uri: metadataUri,
      });
      setSignature(signature);

      // 4. The PDF goes to Pinata's public network
      const { url: fileUri } = await uploadSoloAssetPdf({
        file,
        version,
        docHash,
        owner,
        groupId,
      });
      setFileUri(fileUri);

      // 5. The version is stored
      await saveSoloAsset({
        collectionId,
        creatorWallet: owner,
        version,
        ...values,
        price,
        fileUri,
        metadataUri,
        nftAddress: asset,
        mintTxSignature: signature,
      });
      setSavedVersion(version);
      return true;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not publish the version",
      );
      return false;
    }
  };

  return (
    <AssetForm
      isTeam={false}
      next={next}
      onSubmit={onSubmit}
      status={
        <>
          {metadataUri && (
            <StatusAlert title="Version metadata uploaded" href={metadataUri} />
          )}
          {signature && (
            <StatusAlert
              title="Version minted on Solana"
              href={explorerTxUrl(signature)}
            />
          )}
          {fileUri && <StatusAlert title="PDF uploaded" href={fileUri} />}
          {savedVersion && (
            <StatusAlert title="Version saved">
              {savedVersion} is in your collection now.
            </StatusAlert>
          )}
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
        </>
      }
    />
  );
};
