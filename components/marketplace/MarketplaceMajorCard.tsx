import { Badge } from "@/components/ui/badge";
import { AppLinkButton } from "@/components/commons/AppLinkButton";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { formatDate } from "@/components/utils";
import { cn } from "@/lib/utils";
import type { MarketplaceCollectionDetail } from "@/server/marketplace";

// One major of a collection for a buyer: what it is, the version they would
// read and its price. Its button opens the major page
export const MarketplaceMajorCard = ({
  collectionId,
  major,
  isLatest,
}: {
  collectionId: string;
  major: MarketplaceCollectionDetail["majorList"][number];
  isLatest: boolean;
}) => (
  <Card
    className={cn(
      "h-full justify-between",
      isLatest && "ring-2 ring-primary/40",
    )}
  >
    <CardContent className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-heading text-3xl font-semibold">
          {major.major}
        </span>
        {isLatest ? (
          <Badge className="bg-primary/10 text-primary">Latest</Badge>
        ) : (
          <Badge variant="secondary">Earlier major</Badge>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-lg leading-snug font-semibold break-words">
          {major.title}
        </h3>
        <p className="text-sm break-words whitespace-pre-line text-muted-foreground">
          {major.description}
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary">{major.documentType}</Badge>
        <Badge variant="secondary">{major.language}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        You read {major.latestVersion}, published {formatDate(major.createdAt)}
      </p>
    </CardContent>
    <CardFooter className="items-center justify-between gap-2 border-t bg-muted/40 py-4">
      <div className="flex items-baseline gap-1.5">
        {major.priceUsd !== null && (
          <span className="text-2xl font-semibold">
            ${major.priceUsd.toFixed(2)}
          </span>
        )}
        <span className="text-sm text-muted-foreground">/ 60 days</span>
      </div>
      <AppLinkButton
        href={`/marketplace/collections/${collectionId}/${major.major}`}
        outline
      >
        View {major.major}
      </AppLinkButton>
    </CardFooter>
  </Card>
);
