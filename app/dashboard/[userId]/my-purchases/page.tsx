import { Store } from "lucide-react";
import { AppLinkButton } from "@/components/commons/AppLinkButton";
import { AccessLegend } from "@/components/my-purchases/AccessLegend";
import { PurchaseCard } from "@/components/my-purchases/PurchaseCard";
import { Card, CardContent } from "@/components/ui/card";
import { getPurchaseList } from "@/server/my-purchases";

// The majors a user bought, expired ones too, grouped by collection
export default async function Page({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const collectionList = await getPurchaseList(userId);

  return (
    <div className="flex w-full max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">My purchases</h1>
        <p className="max-w-3xl text-muted-foreground">
          Each card is a major version you bought. You read its latest version,
          and updates the authors publish during your access are included.
          Access lasts 60 days; after that you can buy it again.
        </p>
      </header>
      <AccessLegend />
      {collectionList.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Store className="size-8 text-muted-foreground" />
            <h2 className="text-lg font-semibold">No purchases yet</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              The papers you buy will show up here, with the days of access you
              have left.
            </p>
            <AppLinkButton href="/marketplace">
              Browse the marketplace
            </AppLinkButton>
          </CardContent>
        </Card>
      ) : (
        collectionList.map((collection) => (
          <section
            key={collection.collectionId}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold tracking-tight">
                  {collection.collectionName}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {collection.purchaseList.filter((p) => p.isActive).length}{" "}
                  active ·{" "}
                  {collection.purchaseList.filter((p) => !p.isActive).length}{" "}
                  expired
                </p>
              </div>
              <AppLinkButton
                href={`/marketplace/collections/${collection.collectionId}`}
                outline
                icon={Store}
              >
                View collection
              </AppLinkButton>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {collection.purchaseList.map((purchase) => (
                <PurchaseCard
                  key={purchase.id}
                  userId={userId}
                  purchase={purchase}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
