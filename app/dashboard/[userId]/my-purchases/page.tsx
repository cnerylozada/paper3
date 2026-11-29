import { Store } from "lucide-react";
import { AppLinkButton } from "@/components/commons/AppLinkButton";
import { AccessLegend } from "@/components/my-purchases/AccessLegend";
import { Card, CardContent } from "@/components/ui/card";

// The majors a user bought. Buying is not built yet, so there is nothing to list
export default function Page() {
  return (
    <div className="flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">My purchases</h1>
        <p className="max-w-3xl text-muted-foreground">
          Each card is a major version you bought. You read its latest version,
          and updates the authors publish during your access are included.
          Access lasts 60 days; after that you can buy it again.
        </p>
      </header>
      <AccessLegend />
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <Store className="size-8 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No purchases yet</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            The papers you buy will show up here, with the days of access you
            have left.
          </p>
          <AppLinkButton href="/marketplace">
            Browse the marketplace
          </AppLinkButton>
        </CardContent>
      </Card>
    </div>
  );
}
