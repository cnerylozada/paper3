"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AppButton } from "@/components/commons/AppButton";
import { AppTextInput } from "@/components/commons/AppTextInput";
import { FormField } from "@/components/commons/FormField";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { MAX_PAYEE_LENGTH } from "./models";
import { createCashOutOrder, type Order, type Quote } from "@/server/pollar";

// Step 2: the quote, and the bank account that receives the soles. Pollar
// says which fields it needs (requiredFields of the quote's legs), so the form
// is built from them
export const PayeeForm = ({
  userId,
  quote,
  onOrder,
  onBack,
}: {
  userId: string;
  quote: Quote;
  onOrder: (order: Order) => void;
  onBack: () => void;
}) => {
  const [error, setError] = useState<string | null>(null);
  const fieldList = quote.legs.flatMap((leg) => leg.requiredFields ?? []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Record<string, string>>();

  const onSubmit = async (values: Record<string, string>) => {
    setError(null);
    const payee = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, value.trim()]),
    );
    const result = await createCashOutOrder(userId, quote.quoteId, payee);
    if (result.ok) onOrder(result.data);
    else setError(result.error);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 p-4">
        <div>
          <p className="text-xs text-muted-foreground">You send</p>
          <p className="text-xl font-semibold tabular-nums">
            {quote.amountIn} USDC
          </p>
        </div>
        <ArrowRight className="size-4 text-muted-foreground" />
        <div>
          <p className="text-xs text-muted-foreground">You get</p>
          <p className="text-xl font-semibold text-green-700 tabular-nums dark:text-green-400">
            S/ {quote.amountOut}
          </p>
        </div>
        <p className="w-full text-xs text-muted-foreground">
          Valid until{" "}
          {new Date(quote.expiresAt).toLocaleTimeString("en-US", {
            timeStyle: "short",
          })}
          {quote.etaSeconds > 0 &&
            ` · arrives in about ${Math.ceil(quote.etaSeconds / 60)} min`}
        </p>
      </div>

      <p className="text-sm text-muted-foreground">
        Devnet: the payout is simulated, so any name and any account digits
        work.
      </p>

      {fieldList.map((field) => {
        const id = `payee-${field.key}`;
        // Pollar's pattern must match the whole value (it comes unanchored)
        const pattern = field.pattern
          ? new RegExp(`^(?:${field.pattern})$`)
          : null;
        const rules = {
          validate: (value: string) => {
            const trimmed = value.trim();
            if (!trimmed) return field.optional || `Enter ${field.label}`;
            if (pattern && !pattern.test(trimmed)) {
              return field.hint ?? `${field.label} is not valid`;
            }
            return true;
          },
        };
        return field.type === "select" ? (
          <FormField
            key={field.key}
            id={id}
            label={field.label}
            hint={field.hint}
            error={errors[field.key]?.message}
          >
            <select
              id={id}
              className="h-9 rounded-md border bg-transparent px-3 text-sm"
              {...register(field.key, rules)}
            >
              {field.options?.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
        ) : (
          <AppTextInput
            key={field.key}
            id={id}
            label={field.label}
            type={field.type}
            // A digits pattern (the CCI) opens the numeric keyboard
            inputMode={field.pattern?.startsWith("\\d") ? "numeric" : undefined}
            maxLength={MAX_PAYEE_LENGTH}
            placeholder={field.placeholder}
            hint={field.hint}
            error={errors[field.key]?.message}
            {...register(field.key, rules)}
          />
        );
      })}

      <div className="flex flex-wrap gap-2">
        <AppButton type="submit" loading={isSubmitting}>
          Create the order
        </AppButton>
        <AppButton type="button" outline onClick={onBack}>
          Change the amount
        </AppButton>
      </div>
      {error && (
        <StatusAlert variant="warning" title="Could not create the order">
          {error}
        </StatusAlert>
      )}
    </form>
  );
};
