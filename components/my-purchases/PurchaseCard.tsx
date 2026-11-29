import { Clock, FileText } from "lucide-react";
import { AppLinkButton } from "@/components/commons/AppLinkButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { formatDate } from "@/components/utils";
import { cn } from "@/lib/utils";
import type { Purchase } from "@/server/my-purchases";
import { ACCESS_DAYS, ENDING_SOON_DAYS } from "./models";

// One major a user bought. Active: they read its latest version until the
// access ends (the bar shows how much is left). Expired: they can buy it again.
// Reading opens the viewer; buying is not built yet, so its button is disabled
export const PurchaseCard = ({
  userId,
  purchase,
}: {
  userId: string;
  purchase: Purchase;
}) => {
  const isEndingSoon = purchase.daysLeft <= ENDING_SOON_DAYS;

  return (
    <Card
      size="sm"
      className={cn(
        "h-full justify-between",
        purchase.isActive ? "ring-2 ring-green-600/20" : "bg-muted/30",
      )}
    >
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "font-heading text-2xl font-semibold",
              !purchase.isActive && "text-muted-foreground",
            )}
          >
            {purchase.major}
          </span>
          {purchase.isActive ? (
            <Badge className="bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300">
              Active
            </Badge>
          ) : (
            <Badge variant="secondary">Expired</Badge>
          )}
        </div>

        <h3 className="text-base leading-snug font-semibold break-words">
          {purchase.title}
        </h3>

        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 py-2">
          <span className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <FileText className="size-4 shrink-0" />
            {purchase.isActive ? "Latest version" : "Last version you had"}
          </span>
          <span className="font-semibold">{purchase.readVersion}</span>
        </div>

        {purchase.isActive ? (
          <div className="flex flex-col gap-1.5">
            <div
              role="progressbar"
              aria-label="Access left"
              aria-valuemin={0}
              aria-valuemax={ACCESS_DAYS}
              aria-valuenow={purchase.daysLeft}
              className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full",
                  isEndingSoon ? "bg-amber-500" : "bg-green-600",
                )}
                style={{
                  width: `${Math.min(100, (purchase.daysLeft / ACCESS_DAYS) * 100)}%`,
                }}
              />
            </div>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="size-3.5" />
              Until {formatDate(purchase.expiresAt)} ·{" "}
              <span
                className={cn(
                  "font-medium",
                  isEndingSoon
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-foreground",
                )}
              >
                {purchase.daysLeft} {purchase.daysLeft === 1 ? "day" : "days"}{" "}
                left
              </span>
            </p>
          </div>
        ) : (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-3.5" />
            Ended {formatDate(purchase.expiresAt)}
          </p>
        )}
      </CardContent>

      <CardFooter className="items-center justify-between gap-2 border-t">
        <span className="text-sm text-muted-foreground">
          Paid{" "}
          <span className="font-medium text-foreground">
            {purchase.paidUsd.toFixed(2)} USDC
          </span>
        </span>
        {purchase.isActive ? (
          <AppLinkButton
            href={`/dashboard/${userId}/my-purchases/${purchase.id}`}
            outline
          >
            Read {purchase.readVersion}
          </AppLinkButton>
        ) : (
          <Button disabled>
            Buy again · {purchase.currentPriceUsd.toFixed(2)} USDC
          </Button>
        )}
      </CardFooter>
    </Card>
  );
};
