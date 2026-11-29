import { notFound } from "next/navigation";
import { BackLink } from "@/components/commons/BackLink";
import { PdfReader } from "@/components/my-purchases/PdfReader";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/components/utils";
import { getPurchaseToRead } from "@/server/my-purchases";

// Reads the latest version of a major the user bought, while the access lasts
export default async function Page({
  params,
}: {
  params: Promise<{ userId: string; purchaseId: string }>;
}) {
  const { userId, purchaseId } = await params;
  const purchase = await getPurchaseToRead(userId, purchaseId);
  if (!purchase) notFound();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackLink href={`/dashboard/${userId}/my-purchases`}>
          My purchases
        </BackLink>
        <p className="text-sm text-muted-foreground">
          {purchase.collectionName}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight break-words">
          {purchase.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="secondary">{purchase.major}</Badge>
          <Badge className="bg-primary/10 text-primary">
            Reading {purchase.readVersion}
          </Badge>
          <span className="text-muted-foreground">
            Access until {formatDate(purchase.expiresAt)} · {purchase.daysLeft}{" "}
            {purchase.daysLeft === 1 ? "day" : "days"} left
          </span>
        </div>
      </div>
      <PdfReader url={purchase.fileUri} />
    </div>
  );
}
