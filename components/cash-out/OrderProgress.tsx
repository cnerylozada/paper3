"use client";

import { useSignTransaction } from "@privy-io/react-auth/solana";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { AppButton } from "@/components/commons/AppButton";
import { CopyAddress } from "@/components/CopyAddress";
import { StatusAlert } from "@/components/commons/StatusAlert";
import { useWalletAddress } from "@/components/hooks";
import { Badge } from "@/components/ui/badge";
import { getCashOutOrder, signCashOutLeg, type Order } from "@/server/pollar";
import { FINAL_STATE_LIST, POLL_FALLBACK_MS, STATE_LABEL } from "./models";
import { signLeg } from "./onchain/signLeg";

// Step 3: the order runs on Pollar. When it asks for a signature the student
// signs in their wallet (always from a click, never while polling); otherwise
// it is read again at nextPollAfter until it is completed, failed or refunded
export const OrderProgress = ({
  userId,
  order,
  onOrder,
  onRestart,
}: {
  userId: string;
  order: Order;
  onOrder: (order: Order) => void;
  onRestart: () => void;
}) => {
  const { wallet } = useWalletAddress();
  const { signTransaction } = useSignTransaction();
  const [isSigning, setIsSigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFinal = FINAL_STATE_LIST.includes(order.state);
  const action =
    order.pendingAction?.kind === "SIGNATURE" ? order.pendingAction : null;

  useEffect(() => {
    // null: final, or a leg stopped and `failure` says who acts
    if (isFinal || order.nextPollAfter === null) return;
    const wait = order.nextPollAfter
      ? Math.max(1000, new Date(order.nextPollAfter).getTime() - Date.now())
      : POLL_FALLBACK_MS;
    const timer = setTimeout(async () => {
      const result = await getCashOutOrder(userId, order.id);
      if (result.ok) onOrder(result.data);
      else setError(result.error);
    }, wait);
    return () => clearTimeout(timer);
  }, [userId, order, isFinal, onOrder]);

  const onSign = async () => {
    if (!wallet || !action?.payload || !action.actionId) return;
    setError(null);
    setIsSigning(true);
    try {
      const signedPayload = await signLeg({
        wallet,
        signTransaction,
        payload: action.payload,
      });
      const result = await signCashOutLeg(
        userId,
        order.id,
        action.legIndex ?? 0,
        action.actionId,
        signedPayload,
      );
      if (result.ok) {
        onOrder(result.data);
        return;
      }
      setError(result.error);
      // A lapsed action: read the order now, it already has a new one to sign
      const latest = await getCashOutOrder(userId, order.id);
      if (latest.ok) onOrder(latest.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign");
    } finally {
      setIsSigning(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {order.state === "completed" ? (
          <CircleCheck className="size-5 text-green-600" />
        ) : (
          !isFinal && (
            <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
          )
        )}
        <p className="font-semibold">
          {STATE_LABEL[order.state] ?? order.state}
        </p>
        <Badge variant="outline" className="font-mono">
          {order.state}
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        Order <CopyAddress value={order.id} />
      </div>

      {action && (
        <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-4">
          <p className="text-sm">
            {action.summary ?? "Sign the transfer of your USDC"}
          </p>
          <p className="text-xs text-muted-foreground">
            Sign within about a minute. Pollar pays the fee and sends it.
          </p>
          <AppButton
            onClick={onSign}
            loading={isSigning}
            disabled={!wallet}
            className="self-start"
          >
            Sign in my wallet
          </AppButton>
        </div>
      )}

      {order.state === "completed" && (
        <StatusAlert title="Done">
          The soles were sent to your bank account (simulated on devnet).
        </StatusAlert>
      )}
      {order.failure && (
        <StatusAlert variant="warning" title="The order stopped">
          {order.failure.detail ?? order.failure.code}
        </StatusAlert>
      )}
      {error && (
        <StatusAlert variant="warning" title="Something went wrong">
          {error}
        </StatusAlert>
      )}
      {isFinal && (
        <AppButton outline onClick={onRestart} className="self-start">
          Cash out again
        </AppButton>
      )}
    </div>
  );
};
