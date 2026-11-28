"use server";

import { getNextVersion } from "@/components/assets/version";
import { supabase } from "@/lib/supabase";

// Public: the collections with at least one minted version, each with its
// latest minted version. Only what the marketplace shows (no files, no wallets)
export const getMarketplaceCollectionList = async () => {
  const { data, error } = await supabase
    .from("collections")
    .select(
      "id, mode, name, field, keywords, members:collection_members(count), assets(version, price_usd, title, description, document_type, language, created_at, mint_tx_signature)",
    );
  if (error) {
    throw new Error("Could not get the marketplace");
  }

  return data
    .flatMap(({ members, assets, ...collection }) => {
      const mintedList = assets.filter((a) => a.mint_tx_signature);
      const latestVersion = getNextVersion(
        mintedList.map((a) => a.version),
      ).latest;
      const latest = mintedList.find((a) => a.version === latestVersion);
      if (!latest) return [];
      // The price is the one of the latest version's major (its .0 row)
      const major = latest.version.split(".")[0];
      const priceUsd =
        mintedList.find((a) => a.version === `${major}.0`)?.price_usd ?? null;
      return [
        {
          ...collection,
          memberCount: members[0]?.count ?? 1,
          majorCount: new Set(mintedList.map((a) => a.version.split(".")[0]))
            .size,
          latest: {
            priceUsd,
            version: latest.version,
            title: latest.title,
            description: latest.description,
            documentType: latest.document_type,
            language: latest.language,
            createdAt: latest.created_at,
          },
        },
      ];
    })
    .sort((a, b) => b.latest.createdAt.localeCompare(a.latest.createdAt));
};

export type MarketplaceCollection = Awaited<
  ReturnType<typeof getMarketplaceCollectionList>
>[number];
