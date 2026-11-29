"use client";

import { address } from "@solana/kit";
import { useClient, useRequest } from "@solana/react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { useCallback } from "react";
import { CopyAddress } from "@/components/CopyAddress";
import { useWalletAddress } from "@/components/hooks";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { explorerAddressUrl, formatTokenAmount } from "@/components/utils";
import { AppClient } from "@/lib/solana";
import { cn } from "@/lib/utils";
import { WithdrawButton } from "./WithdrawButton";

// The USDC in the collection's revenue vault right now: what buyers paid and
// the authors have not withdrawn yet, and the connected member's share of it.
// Everything is read from the chain
export const VaultBalance = ({
  userId,
  vault,
}: {
  userId: string;
  vault: string;
}) => {
  const client = useClient<AppClient>();
  const { wallet } = useWalletAddress();

  // The vault is the pot's USDC account, so its owner is the pot
  const source = useCallback(async () => {
    const [{ value: balance }, vaultAccount] = await Promise.all([
      client.rpc.getTokenAccountBalance(address(vault)).send(),
      client.token.accounts.token.fetch(address(vault)),
    ]);
    const pot = await client.paper3Split.accounts.pot.fetch(
      vaultAccount.data.owner,
    );
    return { balance, pot };
  }, [client, vault]);
  const { data, status, refresh } = useRequest(source);
  const isFetching = status === "fetching";

  // Each member is owed an equal part of everything ever paid (what is in the
  // vault plus what was withdrawn) minus what they already took
  const memberList = data?.pot.data.members ?? [];
  const me = memberList.find((member) => member.wallet === wallet?.address);
  const totalEarned = data
    ? BigInt(data.balance.amount) + data.pot.data.totalWithdrawn
    : BigInt(0);
  const owed = me
    ? totalEarned / BigInt(memberList.length) - me.withdrawn
    : BigInt(0);
  const myShare = owed > BigInt(0) ? owed : BigInt(0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Revenue vault</CardTitle>
        <CardDescription>What buyers paid and is not withdrawn</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {status === "error" ? (
          <div className="flex items-center gap-1">
            <p role="alert" className="text-sm text-destructive">
              Balance unavailable.
            </p>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Refresh vault balance"
              title="Refresh vault balance"
              disabled={isFetching}
              onClick={() => refresh()}
            >
              <RefreshCw className={cn(isFetching && "animate-spin")} />
            </Button>
          </div>
        ) : data ? (
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-tight tabular-nums">
              {data.balance.uiAmountString}
            </span>
            <span className="text-lg text-muted-foreground">USDC</span>
          </p>
        ) : (
          <Skeleton className="h-10 w-40" />
        )}
        {data && (
          <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-3 text-sm">
            <p className="text-muted-foreground">
              Split equally between {memberList.length}{" "}
              {memberList.length === 1 ? "author" : "authors"}.{" "}
              {me && (
                <>
                  Yours:{" "}
                  <span className="font-semibold text-foreground">
                    {formatTokenAmount(myShare, data.balance.decimals)} USDC
                  </span>
                </>
              )}
            </p>
            {me && (
              <WithdrawButton
                userId={userId}
                pot={data.pot.address}
                disabled={myShare === BigInt(0)}
                onWithdrawn={refresh}
              />
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CopyAddress value={vault} />
          <a
            href={explorerAddressUrl(vault)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
          >
            Explorer
            <ExternalLink className="size-3" />
          </a>
        </div>
      </CardContent>
    </Card>
  );
};
