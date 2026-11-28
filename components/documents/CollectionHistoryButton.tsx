"use client";

import { useClient } from "@solana/react";
import { FileText } from "lucide-react";
import { useState } from "react";
import { AppButton } from "@/components/commons/AppButton";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { explorerAddressUrl, explorerTxUrl } from "@/components/utils";
import type { AppClient } from "@/lib/solana";
import { getCollectionHistory } from "@/server/history";
import { getTxInfoMap, getVaultAddress } from "./onchain";
import { getQr } from "./qr";

// Any member downloads the provenance record of the collection: its authors,
// where the versions are held and every transaction as a timeline with QRs
export const CollectionHistoryButton = ({
  userId,
  collectionId,
}: {
  userId: string;
  collectionId: string;
}) => {
  const client = useClient<AppClient>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onClick = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const history = await getCollectionHistory({ userId, collectionId });
      const { collection, assetList } = history;

      const signatureList = [
        collection.tx_signature,
        ...assetList.flatMap((a) => [
          ...(a.proposal_tx_signature ? [a.proposal_tx_signature] : []),
          ...a.approvalList.map((p) => p.txSignature),
          a.mintTxSignature,
        ]),
      ];
      const vault = collection.multisig_pda
        ? await getVaultAddress(collection.multisig_pda)
        : null;
      const addressList = [collection.nft_address, ...(vault ? [vault] : [])];

      // Each QR opens its signature or address in the explorer
      const urlList = [
        ...signatureList.map((s) => [s, explorerTxUrl(s)]),
        ...addressList.map((a) => [a, explorerAddressUrl(a)]),
      ];
      const [txInfoMap, qrList] = await Promise.all([
        getTxInfoMap(client, signatureList),
        Promise.all(urlList.map(([, url]) => getQr(url))),
      ]);
      const qrMap = Object.fromEntries(
        urlList.map(([key], i) => [key, qrList[i]]),
      );

      // Loaded on click: the PDF library is big and only needed here
      const { pdf } = await import("@react-pdf/renderer");
      const { CollectionHistoryDocument } =
        await import("./CollectionHistoryDocument");
      const blob = await pdf(
        <CollectionHistoryDocument
          history={history}
          vault={vault}
          txInfoMap={txInfoMap}
          qrMap={qrMap}
          generatedBy={userId}
        />,
      ).toBlob();

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `paper3-provenance-${collection.name}.pdf`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the PDF");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <AppButton outline icon={FileText} onClick={onClick} loading={isLoading}>
        Download provenance record
      </AppButton>
      {error && (
        <StatusAlert variant="warning" title="Could not create the PDF">
          {error}
        </StatusAlert>
      )}
    </div>
  );
};
