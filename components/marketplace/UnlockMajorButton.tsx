"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { useClient } from "@solana/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppButton } from "@/components/commons/AppButton";
import { AppLinkButton } from "@/components/commons/AppLinkButton";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { useUserId, useWalletAddress } from "@/components/hooks";
import type { AppClient } from "@/lib/solana";
import { payMajor, type PaymentRequirement } from "./onchain/payMajor";

const USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"; // Circle devnet

// Buys a major with x402: ask, get a 402 with the price, pay it from the
// wallet, ask again with the payment. Then the buyer reads its latest version
export const UnlockMajorButton = ({
  collectionId,
  major,
  priceUsd,
}: {
  collectionId: string;
  major: string; // v1, v2...
  priceUsd: number; // the price shown: never pay more
}) => {
  const router = useRouter();
  const userId = useUserId();
  const { wallet } = useWalletAddress();
  const client = useClient<AppClient>();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!userId) {
    return (
      <AppLinkButton href="/login" className="w-full">
        Log in to unlock {major}
      </AppLinkButton>
    );
  }

  const url = `/api/collections/${collectionId}/majors/${major}/purchase`;
  const request = (payment?: string) =>
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(payment && { "X-PAYMENT": payment }),
      },
      body: JSON.stringify({ userId }),
    });

  const onClick = async () => {
    if (!wallet) return;
    setError(null);
    setIsPaying(true);
    try {
      let response = await request();
      if (response.status === 402) {
        const { accepts } = await response.json();
        const requirement: PaymentRequirement = accepts?.[0];
        // Only USDC on devnet, and never more than the price shown
        if (
          requirement?.asset !== USDC_MINT ||
          requirement.network !== "solana-devnet" ||
          Number(requirement.maxAmountRequired) >
            Math.round(priceUsd * 1_000_000)
        ) {
          throw new Error("The payment asked is not the one shown");
        }
        const txSignature = await payMajor({
          client,
          wallet,
          signAndSendTransaction,
          requirement,
        });
        const payment = btoa(
          JSON.stringify({
            x402Version: 1,
            scheme: requirement.scheme,
            network: requirement.network,
            payload: { signature: txSignature },
          }),
        );
        response = await request(payment);
      }
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not unlock");
      router.push(`/dashboard/${userId}/my-purchases/${body.purchaseId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not unlock");
      setIsPaying(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <AppButton
        onClick={onClick}
        loading={isPaying}
        disabled={!wallet}
        className="w-full"
      >
        Unlock {major} for {priceUsd.toFixed(2)} USDC
      </AppButton>
      {error && (
        <StatusAlert variant="warning" title="Could not unlock">
          {error}
        </StatusAlert>
      )}
    </div>
  );
};
