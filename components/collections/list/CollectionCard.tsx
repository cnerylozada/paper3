import { AppLinkButton } from "@/components/commons/AppLinkButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import type { CollectionCardItem } from "@/server/collections";

// One collection of the list: its mode, the user's role in it, its field, its
// name, and either its versions summary or the next step (no versions yet)
export const CollectionCard = ({
  userId,
  collection,
}: {
  userId: string;
  collection: CollectionCardItem;
}) => (
  <Card className="h-full justify-between">
    <CardContent className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            {collection.mode === "solo"
              ? "Solo"
              : `Team of ${collection.memberCount}`}
          </Badge>
          {collection.isCreator ? (
            <Badge className="bg-primary/10 text-primary">Creator</Badge>
          ) : (
            <Badge className="bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300">
              Co-author
            </Badge>
          )}
        </div>
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {collection.field}
        </span>
      </div>
      <h2 className="line-clamp-2 text-xl leading-snug font-semibold">
        {collection.name}
      </h2>
      {collection.latestVersion ? (
        <dl className="grid h-16 grid-cols-3 items-center gap-2 rounded-lg bg-muted/40 px-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Latest</dt>
            <dd className="font-semibold">{collection.latestVersion}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Majors</dt>
            <dd className="font-semibold">{collection.majorCount}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Authors</dt>
            <dd className="font-semibold">{collection.memberCount}</dd>
          </div>
        </dl>
      ) : (
        <p className="flex h-16 items-center rounded-lg border border-dashed bg-muted/40 px-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">No versions yet.</span>{" "}
          {collection.isCreator
            ? "Publish v1.0 to add the first draft."
            : "The creator will publish v1.0."}
        </p>
      )}
    </CardContent>
    <CardFooter className="justify-between gap-2">
      <span className="text-sm text-muted-foreground">
        {collection.publishedAt ? "Published" : "Created"}{" "}
        {new Date(
          collection.publishedAt ?? collection.created_at,
        ).toLocaleString("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </span>
      <AppLinkButton href={`/dashboard/${userId}/collections/${collection.id}`}>
        {collection.isCreator && !collection.latestVersion
          ? "Publish first version"
          : "Open"}
      </AppLinkButton>
    </CardFooter>
  </Card>
);
