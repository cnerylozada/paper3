"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { address } from "@solana/kit";
import { useClient, useRequest } from "@solana/react";
import {
  findAssociatedTokenPda,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { AppButton } from "@/components/commons/AppButton";
import { AppTextInput } from "@/components/commons/AppTextInput";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { useWalletAddress } from "@/components/hooks";
import { formatTokenAmount } from "@/components/utils";
import type { AppClient } from "@/lib/solana";
import { getCashOutQuote, type Quote } from "@/server/pollar";
import { MAX_CASH_OUT_USDC, MIN_CASH_OUT_USDC, USDC_MINT } from "./models";
import { cashOutAmountSchema, type CashOutAmountValues } from "./schemas";

// Step 1: how much USDC of the wallet to cash out, and Pollar's quote in soles
export const AmountForm = ({
  userId,
  onQuote,
}: {
  userId: string;
  onQuote: (quote: Quote) => void;
}) => {
  const client = useClient<AppClient>();
  const { wallet } = useWalletAddress();
  const walletAddress = wallet?.address;
  const [error, setError] = useState<string | null>(null);

  // The wallet's USDC account may not exist yet: that is 0
  const source = useMemo(
    () =>
      walletAddress
        ? async () => {
            const [usdcAccount] = await findAssociatedTokenPda({
              owner: address(walletAddress),
              mint: USDC_MINT,
              tokenProgram: TOKEN_PROGRAM_ADDRESS,
            });
            const account =
              await client.token.accounts.token.fetchMaybe(usdcAccount);
            return account.exists ? account.data.amount : BigInt(0);
          }
        : null,
    [client, walletAddress],
  );
  const { data: balance } = useRequest(source);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CashOutAmountValues>({
    resolver: zodResolver(cashOutAmountSchema),
    defaultValues: { amount: "" },
  });

  const onSubmit = async ({ amount }: CashOutAmountValues) => {
    setError(null);
    const result = await getCashOutQuote(userId, amount);
    if (result.ok) onQuote(result.data);
    else setError(result.error);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <AppTextInput
        id="amount"
        label="Amount in USDC"
        inputMode="decimal"
        placeholder="10"
        hint={`Between ${MIN_CASH_OUT_USDC} and ${MAX_CASH_OUT_USDC} USDC per order`}
        error={errors.amount?.message}
        aside={
          balance !== undefined && (
            <button
              type="button"
              className="text-xs text-primary hover:underline"
              // Cents only: drop what is past 2 decimals
              onClick={() =>
                setValue(
                  "amount",
                  formatTokenAmount(
                    (balance / BigInt(10000)) * BigInt(10000),
                    6,
                  ),
                  { shouldValidate: true },
                )
              }
            >
              In your wallet: {formatTokenAmount(balance, 6)} USDC
            </button>
          )
        }
        {...register("amount")}
      />
      <AppButton
        type="submit"
        loading={isSubmitting}
        disabled={!wallet}
        className="self-start"
      >
        Get a quote in soles
      </AppButton>
      {error && (
        <StatusAlert variant="warning" title="No quote">
          {error}
        </StatusAlert>
      )}
    </form>
  );
};
