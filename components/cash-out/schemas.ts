import { z } from "zod";
import { MAX_CASH_OUT_USDC, MIN_CASH_OUT_USDC } from "./models";

export const cashOutAmountSchema = z.object({
  amount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount like 5 or 5.50")
    .refine(
      (value) =>
        Number(value) >= MIN_CASH_OUT_USDC &&
        Number(value) <= MAX_CASH_OUT_USDC,
      `Between ${MIN_CASH_OUT_USDC} and ${MAX_CASH_OUT_USDC} USDC`,
    ),
});

export type CashOutAmountValues = z.infer<typeof cashOutAmountSchema>;
