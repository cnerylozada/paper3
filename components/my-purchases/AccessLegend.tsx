import { Badge } from "@/components/ui/badge";

// What the status of a purchase means
export const AccessLegend = () => (
  <ul className="flex flex-wrap gap-x-8 gap-y-3 rounded-xl border bg-card p-4 text-sm">
    <li className="flex items-center gap-2">
      <Badge className="bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300">
        Active
      </Badge>
      <span className="text-muted-foreground">You can read it</span>
    </li>
    <li className="flex items-center gap-2">
      <Badge variant="secondary">Expired</Badge>
      <span className="text-muted-foreground">Buy again to read</span>
    </li>
  </ul>
);
