"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { AppButton } from "@/components/commons/AppButton";
import { AppChipGroup } from "@/components/commons/AppChipGroup";
import { AppTextArea } from "@/components/commons/AppTextArea";
import { AppTextInput } from "@/components/commons/AppTextInput";
import { LengthCounter } from "@/components/commons/LengthCounter";
import { RadioCardGroup } from "@/components/commons/RadioCardGroup";
import { Card, CardContent } from "@/components/ui/card";
import { Constants } from "@/lib/database.types";
import { PublishNotes } from "./PublishNotes";
import {
  DEFAULT_PRICE_USD,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_WHATS_NEW_LENGTH,
} from "../models";
import { PdfDropzone } from "./PdfDropzone";
import { soloAssetSchema, type SoloAssetValues } from "./schemas";
import type { NextVersion } from "../version";

// The form of a new version (asset), shared by solo and team collections. What
// happens on submit and the progress shown above the button come from the parent
export const AssetForm = ({
  next,
  isTeam,
  onSubmit,
  status,
}: {
  next: NextVersion;
  isTeam: boolean;
  // Resolves true when the version was saved: the form is cleared then
  onSubmit: (values: SoloAssetValues, version: string) => Promise<boolean>;
  status?: ReactNode;
}) => {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SoloAssetValues>({
    resolver: zodResolver(soloAssetSchema),
    defaultValues: {
      kind: "major",
      title: "",
      description: "",
      price: DEFAULT_PRICE_USD,
      whatsNew: "",
    },
  });

  const kind = useWatch({ control, name: "kind" });
  const titleLength = useWatch({ control, name: "title" }).length;
  const descriptionLength = useWatch({ control, name: "description" }).length;
  const whatsNewLength = useWatch({ control, name: "whatsNew" }).length;

  const version = kind === "minor" && next.minor ? next.minor : next.major;
  const isMajor = version.endsWith(".0");

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
      <Card>
        <CardContent>
          <form
            className="flex flex-col gap-5"
            onSubmit={handleSubmit(async (values) => {
              if (await onSubmit(values, version)) reset();
            })}
            noValidate
          >
            {next.minor && (
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">
                  What kind of change is it?
                </span>
                <Controller
                  name="kind"
                  control={control}
                  render={({ field }) => (
                    <RadioCardGroup
                      label="What kind of change is it?"
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        {
                          value: "major",
                          title: `Major · ${next.major}`,
                          description: `A new milestone: new results or a rewrite. Buyers pay for it separately, with its own price. It starts a new line after ${next.latest}.`,
                        },
                        {
                          value: "minor",
                          title: `Minor · ${next.minor}`,
                          description: `Small fixes and corrections to ${next.latest}. No new price: buyers of this major get it as a free update.`,
                        },
                      ]}
                    />
                  )}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">
                    When to publish which?
                  </span>{" "}
                  Publish a major when you reach a milestone: new results, new
                  data or a rewrite. Publish a minor for typos, a corrected
                  figure, references or formatting. If a buyer of {next.latest}{" "}
                  would feel they received something new, it is a major.
                </p>
              </div>
            )}
            <Controller
              name="file"
              control={control}
              render={({ field }) => (
                <PdfDropzone
                  id="asset-file"
                  label="Draft PDF"
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.file?.message}
                />
              )}
            />
            <AppTextInput
              id="asset-title"
              label="Version title"
              hint={`The title of this draft only. It shows on the ${version} card.`}
              error={errors.title?.message}
              aside={
                <LengthCounter length={titleLength} max={MAX_TITLE_LENGTH} />
              }
              {...register("title")}
            />
            <AppTextArea
              id="asset-description"
              label="Version description"
              hint={`Shown with ${version} in the version list.`}
              maxLength={MAX_DESCRIPTION_LENGTH}
              error={errors.description?.message}
              aside={
                <LengthCounter
                  length={descriptionLength}
                  max={MAX_DESCRIPTION_LENGTH}
                />
              }
              {...register("description")}
            />
            <Controller
              name="documentType"
              control={control}
              render={({ field }) => (
                <AppChipGroup
                  id="asset-document-type"
                  label="Document type"
                  hint="What this version is. It can change between versions, for example from proposal to article."
                  error={errors.documentType?.message}
                  options={Constants.public.Enums.asset_document_type}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              name="language"
              control={control}
              render={({ field }) => (
                <AppChipGroup
                  id="asset-language"
                  label="Language"
                  error={errors.language?.message}
                  options={Constants.public.Enums.asset_language}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {isMajor && (
              <AppTextInput
                id="asset-price"
                label="Price of this major (USD)"
                hint={`Buyers pay it once for ${version} and read its latest update for 60 days. It can't be changed after you publish.`}
                inputMode="decimal"
                error={errors.price?.message}
                {...register("price")}
              />
            )}
            {next.latest && (
              <AppTextArea
                id="asset-whats-new"
                label={`What's new in ${version}`}
                hint={`What changed from ${next.latest}. Optional.`}
                maxLength={MAX_WHATS_NEW_LENGTH}
                error={errors.whatsNew?.message}
                aside={
                  <LengthCounter
                    length={whatsNewLength}
                    max={MAX_WHATS_NEW_LENGTH}
                  />
                }
                {...register("whatsNew")}
              />
            )}
            {status}
            <AppButton
              type="submit"
              loading={isSubmitting}
              className="w-full sm:w-auto sm:self-start"
            >
              {isSubmitting ? "Publishing..." : `Publish ${version}`}
            </AppButton>
          </form>
        </CardContent>
      </Card>
      <aside>
        <PublishNotes
          version={version}
          isTeam={isTeam}
          change={
            kind === "minor" && next.minor
              ? "minor"
              : next.latest
                ? "major"
                : "first"
          }
        />
      </aside>
    </div>
  );
};
