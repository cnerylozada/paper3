"use client";

import { useState } from "react";
import { AppTextInput } from "@/components/commons/AppTextInput";
import { Card, CardContent } from "@/components/ui/card";
import { Constants } from "@/lib/database.types";
import type { MarketplaceCollection } from "@/server/marketplace";
import { FilterSelect } from "./FilterSelect";
import { MarketplaceCard } from "./MarketplaceCard";

const ALL = "All";
const { collection_field, asset_document_type, asset_language } =
  Constants.public.Enums;

// The search and the filters of the marketplace; the type and the language are
// the ones of the latest version
export const MarketplaceBrowser = ({
  collectionList,
}: {
  collectionList: MarketplaceCollection[];
}) => {
  const [search, setSearch] = useState("");
  const [field, setField] = useState<string>(ALL);
  const [documentType, setDocumentType] = useState<string>(ALL);
  const [language, setLanguage] = useState<string>(ALL);

  const text = search.trim().toLowerCase();
  const visibleList = collectionList.filter(
    (c) =>
      (field === ALL || c.field === field) &&
      (documentType === ALL || c.latest.documentType === documentType) &&
      (language === ALL || c.latest.language === language) &&
      (!text ||
        [c.name, c.field, c.latest.title, ...c.keywords].some((value) =>
          value.toLowerCase().includes(text),
        )),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AppTextInput
          id="search"
          label="Search"
          placeholder="Title, keyword or field"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <FilterSelect
          id="field"
          label="Field"
          options={[ALL, ...collection_field]}
          value={field}
          onChange={setField}
        />
        <FilterSelect
          id="type"
          label="Type"
          options={[ALL, ...asset_document_type]}
          value={documentType}
          onChange={setDocumentType}
        />
        <FilterSelect
          id="language"
          label="Language"
          options={[ALL, ...asset_language]}
          value={language}
          onChange={setLanguage}
        />
      </div>

      {visibleList.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-lg font-semibold">
              {collectionList.length === 0
                ? "No papers yet"
                : "Nothing matches your search"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {collectionList.length === 0
                ? "Authors are tokenizing their research. Their papers will show up here."
                : "Try another word or clear a filter."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleList.map((collection) => (
            <MarketplaceCard key={collection.id} collection={collection} />
          ))}
        </div>
      )}
    </div>
  );
};
