import { notFound } from "next/navigation";
import { BackLink } from "@/components/commons/BackLink";
import { MarketplaceMajorCard } from "@/components/marketplace/MarketplaceMajorCard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { KeywordList } from "@/components/commons/KeywordList";
import { RegisteredOnSolana } from "@/components/marketplace/RegisteredOnSolana";
import { formatDate } from "@/components/utils";
import { getMarketplaceCollection } from "@/server/marketplace";

// Public: what a buyer sees of a collection before buying one of its majors
export default async function Page({
  params,
}: {
  params: Promise<{ collectionId: string }>;
}) {
  const { collectionId } = await params;
  const collection = await getMarketplaceCollection(collectionId);
  if (!collection) notFound();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <div className="flex flex-col gap-4">
        <BackLink href="/marketplace">Back to Marketplace</BackLink>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="uppercase">
            {collection.field}
          </Badge>
          <Badge variant="secondary">
            {collection.mode === "solo"
              ? "Solo"
              : `Team of ${collection.authorList.length}`}
          </Badge>
          <RegisteredOnSolana />
        </div>
        <h1 className="max-w-4xl text-3xl font-semibold tracking-tight">
          {collection.name}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {collection.authorList.length === 1 ? "Author" : "Authors"}
          </span>
          {collection.authorList.map((wallet) => (
            <Badge key={wallet} variant="outline" className="font-mono">
              {wallet}
            </Badge>
          ))}
        </div>
      </div>

      <Card className="border-l-4 border-l-primary">
        <CardContent className="flex flex-col gap-3">
          <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            About this research line
          </h2>
          <p>{collection.description}</p>
          <KeywordList keywordList={collection.keywords} />
          <p className="text-xs text-muted-foreground">
            Set when the collection was minted on{" "}
            {formatDate(collection.created_at)}. It doesn&apos;t change between
            versions.
          </p>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            Major versions
          </h2>
          <p className="text-muted-foreground">
            Each major is bought on its own. You read its latest version for 60
            days, updates included.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collection.majorList.map((major, index) => (
            <MarketplaceMajorCard
              key={major.major}
              major={major}
              isLatest={index === 0}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
