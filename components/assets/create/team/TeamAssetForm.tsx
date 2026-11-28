"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { useClient } from "@solana/react";
import { useState } from "react";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { useWalletAddress } from "@/components/hooks";
import { explorerTxUrl } from "@/components/utils";
import type { AppClient } from "@/lib/solana";
import { saveTeamAsset } from "@/server/assets";
import { uploadPdfHashSvg } from "@/server/pinata/assets/hashSvg";
import {
  getTeamCollectionGroupId,
  uploadTeamAssetMetadata,
  uploadTeamAssetPdf,
} from "@/server/pinata/assets/teamAsset";
import { buildSvg, hashFile, toHex } from "../../utils";
import { AssetForm } from "../AssetForm";
import type { SoloAssetValues } from "../schemas";
import type { NextVersion } from "../../version";
import { createAssetProposal } from "./onchain/squads";

// A new version (asset) of a team collection. It is not minted here: a Squads
// proposal is created, and the members approve it later
export const TeamAssetForm = ({
  collectionId,
  collectionName,
  collectionAddress,
  multisigPda,
  memberList,
  next,
}: {
  collectionId: string;
  collectionName: string;
  collectionAddress: string; // the Metaplex Core collection the asset joins
  multisigPda: string;
  memberList: string[]; // wallets of the team, the creator included
  next: NextVersion;
}) => {
  const { wallet, noWalletFallback } = useWalletAddress();
  const client = useClient<AppClient>();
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
      const groupId = await getTeamCollectionGroupId({
        collectionName,
        squad: multisigPda,
      });

      // 1. The PDF's hash becomes an SVG, uploaded to Pinata
      const hash = await hashFile(file);
      const docHash = toHex(hash);
      const { url: image } = await uploadPdfHashSvg({
        svg: buildSvg(hash),
        docHash,
        owner: multisigPda,
        mode: "team",
        groupId,
        version,
      });

      // 2. The JSON with the form's values and the SVG, its URL is the uri
      const { url: metadataUri } = await uploadTeamAssetMetadata({
        ...values,
        version,
        image,
        docHash,
        squad: multisigPda,
        members: memberList,
        groupId,
      });
      setMetadataUri(metadataUri);

      // 3. The proposal to mint the asset is created on the squad
      const { signature, transactionIndex, asset, proposalPda } =
        await createAssetProposal({
          client,
          wallet,
          signAndSendTransaction,
          multisigPda,
          collection: collectionAddress,
          name: values.title,
          uri: metadataUri,
        });
      setSignature(signature);

      // 4. The PDF goes to Pinata's public network
      const { url: fileUri } = await uploadTeamAssetPdf({
        file,
        version,
        docHash,
        squad: multisigPda,
        groupId,
      });
      setFileUri(fileUri);

      // 5. The version is stored, waiting for the approvals
      await saveTeamAsset({
        collectionId,
        creatorWallet: wallet.address,
        version,
        ...values,
        price,
        fileUri,
        metadataUri,
        nftAddress: asset,
        proposalTxSignature: signature,
        transactionIndex,
        proposalPda,
      });
      setSavedVersion(version);
      return true;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not create the proposal",
      );
      return false;
    }
  };

  return (
    <AssetForm
      isTeam
      next={next}
      onSubmit={onSubmit}
      status={
        <>
          {metadataUri && (
            <StatusAlert title="Version metadata uploaded" href={metadataUri} />
          )}
          {signature && (
            <StatusAlert
              title="Proposal created on Solana"
              href={explorerTxUrl(signature)}
            />
          )}
          {fileUri && <StatusAlert title="PDF uploaded" href={fileUri} />}
          {savedVersion && (
            <StatusAlert title="Version saved">
              {savedVersion} will be minted once every member approves it.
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
