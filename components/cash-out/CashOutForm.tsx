"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useWalletAddress } from "@/components/hooks";
import type { Order, Quote } from "@/server/pollar";
import { AmountForm } from "./AmountForm";
import { OrderProgress } from "./OrderProgress";
import { PayeeForm } from "./PayeeForm";

// USDC of the wallet -> soles in a bank account, with Pollar's off-ramp:
// amount and quote, then the bank account, then the order (sign and follow it)
export const CashOutForm = ({ userId }: { userId: string }) => {
  const { wallet, noWalletFallback } = useWalletAddress();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  const restart = () => {
    setQuote(null);
    setOrder(null);
  };

  if (!wallet) return noWalletFallback;

  return (
    <Card>
      <CardContent>
        {order ? (
          <OrderProgress
            userId={userId}
            order={order}
            onOrder={setOrder}
            onRestart={restart}
          />
        ) : quote ? (
          <PayeeForm
            userId={userId}
            quote={quote}
            onOrder={setOrder}
            onBack={restart}
          />
        ) : (
          <AmountForm userId={userId} onQuote={setQuote} />
        )}
      </CardContent>
    </Card>
  );
};
