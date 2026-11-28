import { Badge } from "@/components/ui/badge";

// "Keywords" followed by one chip per keyword
export const KeywordList = ({ keywordList }: { keywordList: string[] }) => (
  <div className="flex flex-wrap items-center gap-2">
    <span className="text-sm text-muted-foreground">Keywords</span>
    {keywordList.map((keyword) => (
      <Badge key={keyword} className="bg-primary/10 text-primary">
        {keyword}
      </Badge>
    ))}
  </div>
);
