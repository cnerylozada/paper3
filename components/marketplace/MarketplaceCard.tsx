import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import type { MarketplaceCollection } from "@/server/marketplace";

// One collection of the marketplace, for a buyer: what it is (field, type,
// language, keywords), its latest version, how many authors stand behind it
// and that it is registered on Solana
export const MarketplaceCard = ({
  collection,
}: {
  collection: MarketplaceCollection;
}) => {
  const { latest } = collection;
  return (
    <Card className="h-full justify-between">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {collection.field}
          </span>
          <span className="flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-400">
            <BadgeCheck className="size-4" />
            Registered on Solana
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="line-clamp-2 text-xl leading-snug font-semibold">
            {collection.name}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{latest.documentType}</Badge>
            <Badge variant="secondary">{latest.language}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {collection.keywords.join(" · ")}
          </p>
        </div>

        <div className="flex flex-col gap-2 rounded-lg bg-muted/40 p-4">
          <div className="flex items-center gap-2 text-xs">
            <Badge className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
              Latest · {latest.version}
            </Badge>
            <span className="text-muted-foreground">
              Published{" "}
              {new Date(latest.createdAt).toLocaleDateString("en-US", {
                dateStyle: "medium",
                timeZone: "UTC",
              })}
            </span>
          </div>
          <h3 className="text-sm font-semibold">{latest.title}</h3>
          <p className="line-clamp-4 text-sm text-muted-foreground">
            {latest.description}
          </p>
        </div>
      </CardContent>
      <CardFooter className="justify-between gap-2 text-sm text-muted-foreground">
        <span>
          {collection.majorCount} major{" "}
          {collection.majorCount === 1 ? "version" : "versions"}
        </span>
        {latest.priceUsd !== null && (
          <span className="font-semibold text-foreground">
            ${latest.priceUsd.toFixed(2)}
          </span>
        )}
        <span className="text-right">
          {collection.mode === "solo"
            ? "Solo author"
            : `Approved by all ${collection.memberCount} authors`}
        </span>
      </CardFooter>
    </Card>
  );
};
