import { CashOutDialog } from "@/components/cash-out/CashOutDialog";
import { MyCollectionList } from "@/components/collections/list/MyCollectionList";
import { TokenBalances } from "@/components/dashboard/TokenBalances";
import { WelcomeUser } from "@/components/dashboard/WelcomeUser";

export default async function Page({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <WelcomeUser />
      <TokenBalances />
      <div>
        <CashOutDialog userId={userId} />
      </div>
      <MyCollectionList params={params} />
    </div>
  );
}
