"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { useClient } from "@solana/react";
import { useState } from "react";
import { CashOutDialog } from "@/components/cash-out/CashOutDialog";
import { AppButton } from "@/components/commons/AppButton";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { useWalletAddress } from "@/components/hooks";
import { explorerTxUrl } from "@/components/utils";
import type { AppClient } from "@/lib/solana";
import { withdrawMyShare } from "./onchain/withdraw";

// The member moves their share of the pot to their own wallet, then can cash
// it out to soles with Pollar
export const WithdrawButton = ({
  userId,
  pot,
  disabled,
  onWithdrawn,
}: {
  userId: string;
  pot: string;
  disabled: boolean; // nothing to withdraw
  onWithdrawn: () => void; // reads the vault again
}) => {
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
      const signature = await withdrawMyShare({
        client,
        wallet,
        signAndSendTransaction,
        pot,
      });
      setTxSignature(signature);
      onWithdrawn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not withdraw");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <AppButton
        onClick={onClick}
        loading={isSending}
        disabled={!wallet || disabled}
      >
        Withdraw to my wallet
      </AppButton>

      {txSignature && (
        <>
          <StatusAlert
            title="Your share is in your wallet"
            href={explorerTxUrl(txSignature)}
          />
          <CashOutDialog userId={userId} />
        </>
      )}
      {error && (
        <StatusAlert variant="warning" title="Could not withdraw">
          {error}
        </StatusAlert>
      )}
    </div>
  );
};
