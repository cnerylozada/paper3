"use client";

import { address } from "@solana/kit";
import { useClient, useRequest } from "@solana/react";
import { findAssociatedTokenPda } from "@solana-program/token";
import { RefreshCw } from "lucide-react";
import { useMemo } from "react";
import { CopyAddress } from "@/components/CopyAddress";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatTokenAmount } from "@/components/utils";
import { AppClient } from "@/lib/solana";
import { useWalletAddress } from "@/components/hooks";

// Devnet stablecoins, checked on devnet (6 decimals). USDC is Circle's devnet
// mint; Tether has no official devnet mint, so USDT is a common test mint
const USDC = address("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");
const USDT = address("EJwZgeZrdC8TXTQbQBoL6bfuAnFUUy1PVCMB4DYPzVaS");
const SYMBOL: Record<string, string> = { [USDC]: "USDC", [USDT]: "USDT" };

// Hardcoded for now
const MINTS = [USDC];

export const TokenBalances = () => {
  const client = useClient<AppClient>();
  const { wallet, noWalletFallback } = useWalletAddress();

  const fetchOwnerBalances = useMemo(() => {
    if (!wallet) return null;

    return () =>
      Promise.all(
        MINTS.map(async (mint) => {
          const mintAccount = await client.token.accounts.mint.fetch(mint);

          const [ata] = await findAssociatedTokenPda({
            owner: address(wallet.address),
            mint,
            tokenProgram: mintAccount.programAddress,
          });

          // The ATA only exists on-chain if the wallet has held this token
          const tokenAccount =
            await client.token.accounts.token.fetchMaybe(ata);

          return {
            mint,
            ata,
            balance: tokenAccount.exists
              ? formatTokenAmount(
                  tokenAccount.data.amount,
                  mintAccount.data.decimals,
                )
              : "0",
          };
        }),
      );
  }, [client, wallet]);

  const { data, status, refresh } = useRequest(fetchOwnerBalances);
  const isFetching = status === "fetching";

  if (!wallet) return noWalletFallback;

  return (
    <Card size="sm" className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Token balances</CardTitle>
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Refresh balances"
            title="Refresh balances"
            disabled={isFetching}
            onClick={() => refresh()}
          >
            <RefreshCw className={cn(isFetching && "animate-spin")} />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {status === "error" ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load balances. Try refreshing.
          </p>
        ) : data ? (
          data.map(({ mint, ata, balance }) => (
            <div
              key={mint}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1"
            >
              <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                <span className="text-sm font-semibold text-foreground">
                  {SYMBOL[mint] ?? "Token"}
                </span>
                <span className="flex items-center gap-1.5">
                  Mint <CopyAddress value={mint} />
                </span>
                <span className="flex items-center gap-1.5">
                  Account <CopyAddress value={ata} />
                </span>
              </div>
              <p className="text-base font-semibold tabular-nums">{balance}</p>
            </div>
          ))
        ) : (
          MINTS.map((mint) => <Skeleton key={mint} className="h-8 w-full" />)
        )}
      </CardContent>
    </Card>
  );
};
