import { KeywordList } from "@/components/commons/KeywordList";
import { Card, CardContent } from "@/components/ui/card";

// "About this research line": the description and keywords of a collection.
// `children` is whatever else the page adds below them
export const CollectionAbout = ({
  description,
  keywordList,
  children,
}: {
  description: string;
  keywordList: string[];
  children?: React.ReactNode;
}) => (
  <Card className="border-l-4 border-l-primary">
    <CardContent className="flex flex-col gap-4">
      <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        About this research line
      </h2>
      <p className="leading-relaxed break-words whitespace-pre-line">
        {description}
      </p>
      <KeywordList keywordList={keywordList} />
      {children}
    </CardContent>
  </Card>
);
