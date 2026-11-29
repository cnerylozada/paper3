"use server";

import { getNextVersion } from "@/components/assets/version";
import { supabase } from "@/lib/supabase";

const DAY_MS = 24 * 60 * 60 * 1000;

// A purchase with everything the UI shows. `fileUri` stays on the server: only
// getPurchaseToRead sends it, for the viewer
const PURCHASE_SELECT =
  "id, major, paid_usd, created_at, expires_at, collection_id, collections(name, assets(version, price_usd, title, file_uri, created_at, mint_tx_signature))";

type PurchaseRow = Awaited<ReturnType<typeof queryPurchaseList>>[number];

const queryPurchaseList = async (userId: string, purchaseId?: string) => {
  let query = supabase
    .from("purchases")
    .select(PURCHASE_SELECT)
    .eq("buyer_id", userId)
    .order("created_at", { ascending: false });
  if (purchaseId) query = query.eq("id", purchaseId);
  const { data, error } = await query;
  // 22P02: the id is not a uuid, so no purchase has it
  if (error && error.code !== "22P02") {
    throw new Error("Could not get the purchases");
  }
  return data ?? [];
};

// - `readVersion`: active, the newest minted version of the major (what the
//   buyer reads); expired, the newest one that existed when the access ended
// - `currentPriceUsd`: the major's price today, for "Buy again"
// - `daysLeft` and `isActive` are derived from `expires_at`, never stored
const toPurchase = (row: PurchaseRow) => {
  const assetList = row.collections?.assets ?? [];
  const majorList = assetList.filter(
    (a) => a.mint_tx_signature && a.version.startsWith(`v${row.major}.`),
  );
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(row.expires_at).getTime() - Date.now()) / DAY_MS),
  );
  const isActive = daysLeft > 0;

  const readList = isActive
    ? majorList
    : majorList.filter((a) => a.created_at <= row.expires_at);
  const readVersion = getNextVersion(readList.map((a) => a.version)).latest;
  const read = readList.find((a) => a.version === readVersion);

  return {
    id: row.id,
    major: `v${row.major}`,
    title: read?.title ?? "",
    readVersion: readVersion ?? `v${row.major}.0`,
    paidUsd: row.paid_usd,
    currentPriceUsd:
      majorList.find((a) => a.version === `v${row.major}.0`)?.price_usd ??
      row.paid_usd,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    daysLeft,
    isActive,
    fileUri: read?.file_uri ?? null,
  };
};

// Every purchase of a user, the expired ones too (the UI offers to buy them
// again), grouped by collection, the one bought last first
export const getPurchaseList = async (userId: string) => {
  if (!userId.trim()) {
    throw new Error("Invalid user");
  }

  const rowList = await queryPurchaseList(userId);
  const byCollection = new Map<
    string,
    {
      collectionId: string;
      collectionName: string;
      purchaseList: Omit<ReturnType<typeof toPurchase>, "fileUri">[];
    }
  >();
  for (const row of rowList) {
    const { fileUri, ...purchase } = toPurchase(row);
    void fileUri;
    const group = byCollection.get(row.collection_id) ?? {
      collectionId: row.collection_id,
      collectionName: row.collections?.name ?? "",
      purchaseList: [],
    };
    group.purchaseList.push(purchase);
    byCollection.set(row.collection_id, group);
  }
  return [...byCollection.values()];
};

export type PurchaseCollection = Awaited<
  ReturnType<typeof getPurchaseList>
>[number];
export type Purchase = PurchaseCollection["purchaseList"][number];

// One purchase to read, null if it does not exist, is not the user's or its
// access ended. `fileUri` is `assets.file_uri` of the newest minted version of
// the major (the one the buyer reads). It is only sent here, for the viewer
export const getPurchaseToRead = async (userId: string, purchaseId: string) => {
  if (!userId.trim() || !purchaseId.trim()) {
    throw new Error("Invalid purchase");
  }

  const [row] = await queryPurchaseList(userId, purchaseId);
  if (!row) return null;
  const purchase = toPurchase(row);
  if (!purchase.isActive || !purchase.fileUri) return null;
  return {
    ...purchase,
    fileUri: purchase.fileUri,
    collectionId: row.collection_id,
    collectionName: row.collections?.name ?? "",
  };
};
