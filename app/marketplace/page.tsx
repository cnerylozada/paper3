import { HowBuyingWorks } from "@/components/marketplace/HowBuyingWorks";
import { MarketplaceBrowser } from "@/components/marketplace/MarketplaceBrowser";
import { getMarketplaceCollectionList } from "@/server/marketplace";

// Public: anyone can browse it without logging in
export default async function Page() {
  const collectionList = await getMarketplaceCollectionList();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Marketplace</h1>
        <p className="max-w-3xl text-muted-foreground">
          Student research, draft by draft. Each collection is a research line
          and each paper is checked on Solana: its owner, its version and its
          date.
        </p>
      </div>
      <HowBuyingWorks />
      <MarketplaceBrowser collectionList={collectionList} />
    </div>
  );
}
