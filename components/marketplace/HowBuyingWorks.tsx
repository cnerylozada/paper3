import { Check, Clock, Flag, RefreshCw, Tag } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const PointList = [
  {
    icon: Flag,
    title: "Pay for a milestone",
    text: "Each major (v1, v2, v3) is a finished stage of the research, with its own price set by the authors. You buy only the stage you need.",
  },
  {
    icon: RefreshCw,
    title: "Always the freshest version",
    text: "Minor versions (v1.1, v1.2...) are fixes and corrections. You read the newest one of your major, and every update is free.",
  },
  {
    icon: Tag,
    title: "New stage, new price",
    text: "When the authors reach v2.0 it is a new milestone, sold on its own. Your v1 is never taken from you while your access lasts.",
  },
  {
    icon: Clock,
    title: "60 days of access",
    text: "Read it for 60 days from the day you buy. A short, fair price for what you need now, with no long commitment.",
  },
];

const WinList = [
  {
    who: "Buyers win",
    pointList: [
      "You always read the latest corrected version, at no extra cost",
      "You pay for one milestone, not for the whole research line",
      "You know what you get: authors, version and date are verified on Solana",
    ],
  },
  {
    who: "Students win",
    pointList: [
      "You are paid for every milestone you reach, not just once",
      "Fixing a typo or a figure keeps your buyers happy and costs you nothing",
      "Your papers stay yours: you own them as NFTs and set your price",
    ],
  },
];

// The rules of the business, and why they are good for both sides, so a buyer
// knows what they pay for before browsing
export const HowBuyingWorks = () => (
  <Card>
    <CardContent className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">How buying works</h2>
        <p className="text-sm text-muted-foreground">
          Fair for readers, rewarding for the students who do the research.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PointList.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-3">
            <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {text}
              </p>
            </div>
          </div>
        ))}
      </div>

      <p className="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Example:</span> the
        authors publish v1.3 and you buy v1. Within your 60 days they publish
        v1.9: you now read v1.9, with nothing more to pay. When v2.0 comes out,
        it has its own price.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        {WinList.map(({ who, pointList }) => (
          <div
            key={who}
            className="flex flex-col gap-2 rounded-lg bg-primary/5 p-4"
          >
            <h3 className="font-semibold">{who}</h3>
            <ul className="flex flex-col gap-1.5">
              {pointList.map((point) => (
                <li key={point} className="flex gap-2 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);
