"use client";

import { address } from "@solana/kit";
import { useClient, useRequest } from "@solana/react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { useMemo } from "react";
import { CopyAddress } from "@/components/CopyAddress";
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

// The USDC in the collection's revenue vault right now: what buyers paid and
// the authors have not withdrawn yet. It is read from the chain
export const VaultBalance = ({
  vault,
  memberCount,
}: {
  vault: string;
  memberCount: number; // the pot splits what is in it equally between them
}) => {
  const client = useClient<AppClient>();

  const source = useMemo(
    () => client.rpc.getTokenAccountBalance(address(vault)),
    [client, vault],
  );
  const { data, status, refresh } = useRequest(source);
  const isFetching = status === "fetching";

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
              {data.value.uiAmountString}
            </span>
            <span className="text-lg text-muted-foreground">USDC</span>
          </p>
        ) : (
          <Skeleton className="h-10 w-40" />
        )}
        {data && (
          <p className="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
            Split equally between {memberCount}{" "}
            {memberCount === 1 ? "author" : "authors"}:{" "}
            <span className="font-semibold text-foreground">
              {formatTokenAmount(
                BigInt(data.value.amount) / BigInt(memberCount),
                data.value.decimals,
              )}{" "}
              USDC each
            </span>
          </p>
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
