"use server";

const DAY_MS = 24 * 60 * 60 * 1000;

const daysFromNow = (days: number) =>
  new Date(Date.now() + days * DAY_MS).toISOString();

// MOCK: it will read the `purchases` table. Every purchase of a user, the
// expired ones too (the UI offers to buy them again), grouped by collection.
// - `readVersion`: active, the newest minted version of the major (what the
//   buyer reads); expired, the newest one that existed when the access ended
// - `currentPriceUsd`: the major's price today, for "Buy again"
// - `daysLeft` and `isActive` are derived from `expiresAt`, never stored
const getMockCollectionList = () => [
  {
    collectionId: "6f1c0a52-3d1e-4c58-9a0b-0a6c1e7d2f11",
    collectionName: "Fairness in priority-fee markets",
    purchaseList: [
      {
        id: "b7d0b8c4-1c52-4d8a-8d44-5d0a1d0f0a01",
        major: "v2",
        title: "A fairness metric tested on recent blocks",
        readVersion: "v2.3",
        paidUsd: 1.5,
        currentPriceUsd: 1.5,
        createdAt: daysFromNow(-55),
        expiresAt: daysFromNow(5),
      },
      {
        id: "b7d0b8c4-1c52-4d8a-8d44-5d0a1d0f0a02",
        major: "v1",
        title: "First fairness metric on a block sample",
        readVersion: "v1.1",
        paidUsd: 1,
        currentPriceUsd: 1,
        createdAt: daysFromNow(-72),
        expiresAt: daysFromNow(-12),
      },
    ],
  },
  {
    collectionId: "9a3e51f7-62b4-4f0e-b1c3-7e2d4a8c5b22",
    collectionName: "Urban pollinators through the year",
    purchaseList: [
      {
        id: "b7d0b8c4-1c52-4d8a-8d44-5d0a1d0f0a03",
        major: "v1",
        title: "Twelve months of transect counts in five gardens",
        readVersion: "v1.2",
        paidUsd: 2,
        currentPriceUsd: 2,
        createdAt: daysFromNow(-10),
        expiresAt: daysFromNow(50),
      },
    ],
  },
];

// The PDF of every mocked purchase, the same one
const MOCK_FILE_URI =
  "https://coral-giant-donkey-508.mypinata.cloud/ipfs/bafkreifpht4p4bt5eorde2pd2twalehctgbtql5ngs4h3bixpq2d6ytoae";

export const getPurchaseList = async (userId: string) => {
  if (!userId.trim()) {
    throw new Error("Invalid user");
  }

  // Derived from expiresAt, never stored
  return getMockCollectionList().map((collection) => ({
    ...collection,
    purchaseList: collection.purchaseList.map((purchase) => {
      const daysLeft = Math.max(
        0,
        Math.ceil(
          (new Date(purchase.expiresAt).getTime() - Date.now()) / DAY_MS,
        ),
      );
      return { ...purchase, daysLeft, isActive: daysLeft > 0 };
    }),
  }));
};

export type PurchaseCollection = Awaited<
  ReturnType<typeof getPurchaseList>
>[number];
export type Purchase = PurchaseCollection["purchaseList"][number];

// MOCK: one purchase to read, null if it does not exist, is not the user's or
// its access ended. `fileUri` is `assets.file_uri` of the newest minted version
// of the major (the one the buyer reads). It is only sent here, for the viewer
export const getPurchaseToRead = async (userId: string, purchaseId: string) => {
  if (!userId.trim() || !purchaseId.trim()) {
    throw new Error("Invalid purchase");
  }

  const collectionList = await getPurchaseList(userId);
  for (const collection of collectionList) {
    const purchase = collection.purchaseList.find((p) => p.id === purchaseId);
    if (purchase) {
      if (!purchase.isActive) return null;
      return {
        ...purchase,
        collectionId: collection.collectionId,
        collectionName: collection.collectionName,
        fileUri: MOCK_FILE_URI,
      };
    }
  }
  return null;
};
