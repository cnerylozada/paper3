"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { useClient } from "@solana/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppButton } from "@/components/commons/AppButton";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { useWalletAddress } from "@/components/hooks";
import { explorerTxUrl } from "@/components/utils";
import type { AppClient } from "@/lib/solana";
import { saveAssetMint } from "@/server/assets";
import { executeProposal } from "./onchain/squads";

// The creator executes the approved proposal: the vault mints the version on
// Solana and its signature is stored in Supabase
export const ExecuteProposalButton = ({
  assetId,
  multisigPda,
  transactionIndex,
  ready,
}: {
  assetId: string;
  multisigPda: string;
  transactionIndex: number;
  // Every member approved
  ready: boolean;
}) => {
  const router = useRouter();
  const { wallet } = useWalletAddress();
  const client = useClient<AppClient>();
  const { signAndSendTransaction } = useSignAndSendTransaction();

  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txSignature, setTxSignature] = useState<string | null>(null);

  const onClick = async () => {
    if (!wallet) return;
    setError(null);
    setIsSending(true);
    try {
      const signature = await executeProposal({
        client,
        wallet,
        signAndSendTransaction,
        multisigPda,
        transactionIndex,
      });
      setTxSignature(signature);
      await saveAssetMint({
        assetId,
        walletAddress: wallet.address,
        mintTxSignature: signature,
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not execute");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <AppButton
        onClick={onClick}
        loading={isSending}
        disabled={!wallet || !ready}
        className="self-start"
      >
        Execute and mint
      </AppButton>
      {txSignature && (
        <StatusAlert title="Minted" href={explorerTxUrl(txSignature)} />
      )}
      {error && (
        <StatusAlert variant="warning" title="Could not execute">
          {error}
        </StatusAlert>
      )}
    </div>
  );
};
