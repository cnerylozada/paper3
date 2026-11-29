"use server";

import { connection } from "next/server";
import { getNextVersion } from "@/components/assets/version";
import { shortenAddress } from "@/components/utils";
import { supabase } from "@/lib/supabase";

// Public: the collections with at least one minted version, each with its
// latest minted version. Only what the marketplace shows (no files, no wallets)
export const getMarketplaceCollectionList = async () => {
  await connection(); // read on every request, not once at build time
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

// Public: one collection for its page, null if it does not exist or has no
// minted version. Its majors come newest first, each described by its newest
// minted version (the one a buyer reads) and priced by its own .0 row
export const getMarketplaceCollection = async (id: string) => {
  const { data, error } = await supabase
    .from("collections")
    .select(
      "id, mode, name, description, field, keywords, created_at, members:collection_members(is_creator, users(wallet_address)), assets(version, price_usd, title, description, document_type, language, created_at, mint_tx_signature, whats_new)",
    )
    .eq("id", id)
    .maybeSingle();
  // 22P02: the id is not a uuid, so no collection has it
  if (error && error.code !== "22P02") {
    throw new Error("Could not get the collection");
  }
  if (!data) return null;

  const { members, assets, ...collection } = data;
  const mintedList = assets
    .filter((a) => a.mint_tx_signature)
    .sort((a, b) =>
      b.version.localeCompare(a.version, undefined, { numeric: true }),
    );
  if (mintedList.length === 0) return null;

  const majorList = [
    ...new Set(mintedList.map((a) => a.version.split(".")[0])),
  ];
  return {
    ...collection,
    authorList: members
      .flatMap(({ is_creator, users }) =>
        users
          ? [{ wallet: shortenAddress(users.wallet_address), is_creator }]
          : [],
      )
      .sort((a, b) => Number(b.is_creator) - Number(a.is_creator))
      .map((author) => author.wallet),
    majorList: majorList.map((major) => {
      // The list is sorted, so the first one is the newest of the major
      const newest = mintedList.find((a) => a.version.split(".")[0] === major)!;
      return {
        major,
        priceUsd:
          mintedList.find((a) => a.version === `${major}.0`)?.price_usd ?? null,
        latestVersion: newest.version,
        whatsNew: newest.whats_new,
        title: newest.title,
        description: newest.description,
        documentType: newest.document_type,
        language: newest.language,
        createdAt: newest.created_at,
      };
    }),
  };
};

export type MarketplaceCollectionDetail = NonNullable<
  Awaited<ReturnType<typeof getMarketplaceCollection>>
>;
