import { ExternalLink, Upload } from "lucide-react";
import { AppLinkButton } from "@/components/commons/AppLinkButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { explorerTxUrl } from "@/components/utils";
import type { getAssetListByCollection } from "@/server/assets";

type Asset = Awaited<ReturnType<typeof getAssetListByCollection>>[number];

const parse = (version: string) => {
  const [major, minor] = version.slice(1).split(".").map(Number);
  return { major, minor };
};

// The versions of a collection grouped by major, newest major first. Each
// group shows its newest version's title and one row per version
export const AssetVersionList = ({
  assetList,
  createHref,
}: {
  assetList: Asset[];
  // Only for the creator, who can publish a new version
  createHref?: string;
}) => {
  const sorted = [...assetList].sort((a, b) => {
    const [x, y] = [parse(a.version), parse(b.version)];
    return y.major - x.major || y.minor - x.minor;
  });
  const majorList = [...new Set(sorted.map((a) => parse(a.version).major))];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">Versions</h2>
        {createHref ? (
          <AppLinkButton icon={Upload} href={createHref}>
            Publish new version
          </AppLinkButton>
        ) : (
          <span className="text-sm text-muted-foreground">
            Newest major first
          </span>
        )}
      </div>
      {majorList.map((major, index) => {
        const rowList = sorted.filter((a) => parse(a.version).major === major);
        // A version without a mint is only a proposal in Supabase, there is no
        // NFT yet: it does not describe the major until it is minted
        // The price is only in the major's own row (v1.0), not in its minors
        const majorPrice =
          rowList.find((a) => a.version === `v${major}.0`)?.price_usd ?? null;
        const newest = rowList.find((a) => a.mint_tx_signature);
        return (
          <Card key={major}>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-2xl font-semibold">v{major}</span>
                {index === 0 && (
                  <Badge className="bg-primary/10 text-primary">Latest</Badge>
                )}
                {majorPrice !== null && (
                  <span className="ml-auto text-lg font-semibold">
                    ${majorPrice.toFixed(2)}
                  </span>
                )}
              </div>
              {newest && (
                <div className="flex flex-col gap-1 text-sm">
                  <p className="text-muted-foreground">
                    Title of {newest.version}
                  </p>
                  <p className="text-base font-semibold">{newest.title}</p>
                  <p className="text-muted-foreground">
                    Type:{" "}
                    <span className="text-foreground">
                      {newest.document_type}
                    </span>
                    {" · "}
                    Language:{" "}
                    <span className="text-foreground">{newest.language}</span>
                  </p>
                </div>
              )}
              <div className="hidden grid-cols-[3rem_1fr_auto_auto] gap-x-4 border-t pt-3 text-xs font-medium tracking-wide text-muted-foreground uppercase sm:grid">
                <span>Version</span>
                <span>What&apos;s new</span>
                <span>Published</span>
                <span>Mint</span>
              </div>
              <ul className="flex flex-col divide-y border-t sm:border-t-0">
                {rowList.map((asset) => (
                  <li
                    key={asset.version}
                    className="grid grid-cols-2 gap-x-4 gap-y-1 py-3 text-sm sm:grid-cols-[3rem_1fr_auto_auto] sm:items-start sm:py-3"
                  >
                    <span className="order-1 font-semibold sm:order-none">
                      {asset.version}
                    </span>
                    <span
                      title={asset.whats_new ?? undefined}
                      className="order-3 col-span-2 min-w-0 line-clamp-3 leading-relaxed break-words sm:order-none sm:col-span-1"
                    >
                      {!asset.mint_tx_signature ? (
                        <span className="text-muted-foreground">
                          Not minted yet
                        </span>
                      ) : asset.whats_new ? (
                        <>
                          <span className="text-muted-foreground sm:hidden">
                            What&apos;s new:{" "}
                          </span>
                          {asset.whats_new}
                        </>
                      ) : (
                        "First version of this major."
                      )}
                    </span>
                    <span className="order-2 text-right whitespace-nowrap text-muted-foreground sm:order-none">
                      <span className="sm:hidden">Published </span>
                      {new Date(asset.created_at).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    {asset.mint_tx_signature ? (
                      <a
                        href={explorerTxUrl(asset.mint_tx_signature)}
                        target="_blank"
                        rel="noreferrer"
                        className="order-4 col-span-2 inline-flex whitespace-nowrap items-center gap-1 font-medium sm:order-none sm:col-span-1 text-primary hover:underline"
                      >
                        Mint transaction
                        <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      <span className="order-4 col-span-2 text-muted-foreground sm:order-none sm:col-span-1">
                        Waiting for approvals
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        );
      })}
      <p className="text-xs text-muted-foreground">
        Every version stays here. Its SHA-256 is in the NFT image.
      </p>
    </section>
  );
};
