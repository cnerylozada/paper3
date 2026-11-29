import { notFound } from "next/navigation";
import { BackLink } from "@/components/commons/BackLink";
import { RegisteredOnSolana } from "@/components/marketplace/RegisteredOnSolana";
import { UnlockMajorButton } from "@/components/marketplace/UnlockMajorButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/components/utils";
import { getMarketplaceCollection } from "@/server/marketplace";

// Public: one major of a collection. A buyer pays for the major and reads its
// latest version, so this page always shows that one. Buying is x402
export default async function Page({
  params,
}: {
  params: Promise<{ collectionId: string; major: string }>;
}) {
  const { collectionId, major: majorName } = await params;
  const collection = await getMarketplaceCollection(collectionId);
  const index = collection?.majorList.findIndex((m) => m.major === majorName);
  if (!collection || index === undefined || index < 0) notFound();

  const major = collection.majorList[index];
  // The list comes newest first
  const newerMajor = collection.majorList[index - 1]?.major;
  const olderMajorList = collection.majorList
    .slice(index + 1)
    .map((m) => m.major);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-4">
        <BackLink href={`/marketplace/collections/${collectionId}`}>
          Back to {collection.name}
        </BackLink>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            Major version {majorName.slice(1)}
          </Badge>
          <Badge variant="secondary">
            Latest of this major: {major.latestVersion}
          </Badge>
          {newerMajor && (
            <Badge variant="outline">Newer major available: {newerMajor}</Badge>
          )}
          <RegisteredOnSolana />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">{collection.name}</p>
          <h1 className="text-3xl font-semibold tracking-tight break-words">
            {major.title}
          </h1>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardContent className="flex flex-col gap-2">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Description
              </p>
              <p className="break-words whitespace-pre-line">
                {major.description}
              </p>
            </CardContent>
          </Card>

          {major.whatsNew && (
            <Card className="bg-blue-50/60 dark:bg-blue-950/20">
              <CardContent className="flex flex-col gap-2">
                <p className="text-xs font-medium tracking-wide text-blue-700 uppercase dark:text-blue-300">
                  What&apos;s new in {major.latestVersion}
                </p>
                <p className="break-words whitespace-pre-line">
                  {major.whatsNew}
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="flex flex-col gap-3">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {collection.authorList.length === 1 ? "Author" : "Authors"}
              </p>
              <div className="flex flex-wrap gap-2">
                {collection.authorList.map((wallet) => (
                  <Badge key={wallet} variant="outline" className="font-mono">
                    {wallet}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-2">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                About the latest file ({major.latestVersion})
              </p>
              <dl className="grid gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-sm text-muted-foreground">Type</dt>
                  <dd className="font-medium">{major.documentType}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Language</dt>
                  <dd className="font-medium">{major.language}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Uploaded</dt>
                  <dd className="font-medium">{formatDate(major.createdAt)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:sticky lg:top-20">
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">
                60 days of access to {majorName}
              </p>
              {major.priceUsd !== null && (
                <p className="text-4xl font-semibold">
                  {major.priceUsd.toFixed(2)} USDC
                </p>
              )}
            </div>
            {major.priceUsd !== null && (
              <UnlockMajorButton
                collectionId={collectionId}
                major={majorName}
                priceUsd={major.priceUsd}
              />
            )}
            <ul className="flex list-disc flex-col gap-2 border-t pt-4 pl-5 text-sm">
              <li>
                You read the latest version of {majorName}. Updates published
                during your 60 days are included.
              </li>
              {(newerMajor || olderMajorList.length > 0) && (
                <li>
                  {[
                    ...olderMajorList,
                    ...(newerMajor ? [newerMajor] : []),
                  ].join(" and ")}{" "}
                  {olderMajorList.length + (newerMajor ? 1 : 0) === 1
                    ? "is"
                    : "are"}{" "}
                  sold separately.
                </li>
              )}
              <li>Read in paper3 only. No download.</li>
              <li>Payments are final, so check the description first.</li>
            </ul>
            <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
              You sign the payment with your wallet. The USDC goes straight to
              the authors&apos; vault (devnet USDC; your wallet pays a small SOL
              fee).
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
