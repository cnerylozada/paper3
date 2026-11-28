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
import { saveAssetApproval } from "@/server/assets";
import { approveProposal } from "./onchain/squads";

// A member approves the proposal of a version: the vote goes on Solana and its
// signature is stored in Supabase
export const ApproveProposalButton = ({
  assetId,
  multisigPda,
  transactionIndex,
  approved,
}: {
  assetId: string;
  multisigPda: string;
  transactionIndex: number;
  // The member already approved: the button stays, disabled
  approved: boolean;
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
      const signature = await approveProposal({
        client,
        wallet,
        signAndSendTransaction,
        multisigPda,
        transactionIndex,
      });
      setTxSignature(signature);
      await saveAssetApproval({
        assetId,
        walletAddress: wallet.address,
        txSignature: signature,
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not approve");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <AppButton
        onClick={onClick}
        loading={isSending}
        disabled={!wallet || approved}
        className="self-start"
      >
        {approved ? "Approved" : "Approve in my wallet"}
      </AppButton>

      {txSignature && (
        <StatusAlert title="Approval sent" href={explorerTxUrl(txSignature)} />
      )}
      {error && (
        <StatusAlert variant="warning" title="Could not approve">
          {error}
        </StatusAlert>
      )}
    </div>
  );
};
