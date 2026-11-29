"use client";

import { address } from "@solana/kit";
import { useClient, useRequest } from "@solana/react";
import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTokenAmount } from "@/components/utils";
import { AppClient } from "@/lib/solana";

// The summary of a user's collections: how many, and the USDC waiting in their
// vaults for them. A vault splits equally between its authors, so the user's
// part of each one is its balance divided by its members. Read from the chain
export const EarningsSummary = ({
  collectionCount,
  vaultList,
}: {
  collectionCount: number;
  vaultList: { vault: string; memberCount: number }[];
}) => {
  const client = useClient<AppClient>();

  // Several calls, one per vault. A vault that can't be read counts as 0
  const fetchShare = useMemo(
    () => async () => {
      const shareList = await Promise.all(
        vaultList.map(async ({ vault, memberCount }) => {
          try {
            const { value } = await client.rpc
              .getTokenAccountBalance(address(vault))
              .send();
            return {
              amount: BigInt(value.amount),
              memberCount,
              decimals: value.decimals,
            };
          } catch {
            return { amount: BigInt(0), memberCount, decimals: 6 };
          }
        }),
      );
      return {
        decimals: shareList[0]?.decimals ?? 6,
        total: shareList.reduce(
          (sum, s) => sum + s.amount / BigInt(s.memberCount),
          BigInt(0),
        ),
      };
    },
    [client, vaultList],
  );
  const { data } = useRequest(fetchShare);

  return (
    <Card>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted-foreground">Collections</dt>
            <dd className="text-3xl font-semibold tabular-nums">
              {collectionCount}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">
              Waiting in your vaults (your share)
            </dt>
            <dd className="flex items-baseline gap-2">
              {data ? (
                <>
                  <span className="text-3xl font-semibold tabular-nums">
                    {formatTokenAmount(data.total, data.decimals)}
                  </span>
                  <span className="text-muted-foreground">USDC</span>
                </>
              ) : (
                <Skeleton className="h-9 w-28" />
              )}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
};
