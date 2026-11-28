import {
  BookOpenCheck,
  Check,
  Coins,
  FileCheck2,
  FileText,
  Fingerprint,
  GraduationCap,
  Landmark,
  Library,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { AppLinkButton } from "@/components/commons/AppLinkButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const PromiseList = [
  {
    title: "Prove",
    text: "Who wrote a paper, which version it is and when it was published. The record is public and nobody can edit it.",
  },
  {
    title: "Sell",
    text: "Each paper is a digital certificate that belongs to its author, who decides who gets it.",
  },
  {
    title: "Trust",
    text: "Anyone can check the record on their own, without asking us or the author.",
  },
];

// Every actor: the pain they have today and what Paper3 does about it
const RoleList = [
  {
    icon: GraduationCap,
    role: "Students",
    status: "Available now",
    painList: [
      "Someone publishes your idea first and you cannot prove it was yours",
      "Co-authorship is only a promise, until the credit is disputed",
      "Your research earns nothing for you",
    ],
    solutionList: [
      "Every version gets a digital certificate (an NFT) with a date from the Solana blockchain, a public ledger nobody controls",
      "In a team, every co-author approves with their wallet before a version is published",
      "You download a PDF record as proof, and you monetize your papers",
    ],
  },
  {
    icon: Coins,
    role: "Buyers",
    status: "After the MVP",
    painList: [
      "You cannot tell who really owns a paper or which version it is",
      "You pay first and hope the file is the one promised",
    ],
    solutionList: [
      "You see the real owner and the exact version before you pay",
      "Escrow holds your payment and releases it only when the paper is delivered",
      "A unique fingerprint of the file lets you check it is the one promised",
    ],
  },
  {
    icon: BookOpenCheck,
    role: "Reviewers",
    status: "After the MVP",
    painList: [
      "You review work without knowing who wrote it or if it was copied",
      "Reviews are unpaid and tied to nothing you can show later",
    ],
    solutionList: [
      "Authors and date are settled before you read a line",
      "Escrow guarantees you get paid for the review",
      "Your review points to one exact version of the paper",
    ],
  },
  {
    icon: Library,
    role: "Journals",
    status: "Q3",
    painList: [
      "Checking authorship and earlier claims of a submission is slow and manual",
      "Plagiarism and duplicate submissions get through",
    ],
    solutionList: [
      "A layer that proves what was submitted, by whom and when",
      "The full version history of a paper, with its fingerprint, in seconds",
      "It connects to your submission process",
    ],
  },
];

const StepList = [
  {
    icon: Fingerprint,
    title: "Fingerprint your paper",
    text: "We create a unique fingerprint of your PDF. Change a single letter and the fingerprint changes, so it identifies your exact paper.",
  },
  {
    icon: Landmark,
    title: "Register it on Solana",
    text: "Your research becomes a collection and every version (v1.0, v1.1, v2.0) a certificate inside it. The date comes from the blockchain, not from us.",
  },
  {
    icon: FileText,
    title: "Download your proof",
    text: "Get a PDF record with your authors, versions and fingerprints. Each registration has a QR code anyone can scan to check it.",
  },
];

// What powers Paper3 and what each piece does for the user
const StackList = [
  {
    name: "Solana",
    text: "The public blockchain that stores your record and gives every date in it.",
  },
  {
    name: "Metaplex Core",
    text: "The certificates (NFTs) for your collections and versions.",
  },
  {
    name: "Squads",
    text: "Shared team account: every author approves before a version is published.",
  },
  {
    name: "Privy",
    text: "Sign in with Google and get a wallet automatically, no passwords to memorize.",
  },
  {
    name: "Pinata",
    text: "Where your papers and their details are stored.",
  },
  {
    name: "Supabase",
    text: "Keeps your collections, members and approvals.",
  },
];

const ModeList = [
  {
    icon: ShieldCheck,
    title: "Solo",
    text: "You research alone. Each version is registered to your wallet and signed by you.",
  },
  {
    icon: Users,
    title: "Team",
    text: "A research team shares one account. A version is published only after every author approves it, so co-authorship is on record, not just claimed.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-20 py-8 sm:py-14">
      <section className="flex flex-col items-center gap-6 text-center">
        <Logo className="h-16 sm:h-24" />
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
          The trusted layer for academic research
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Paper3 gives every paper a public, tamper-proof record of who wrote it
          and when, so students, buyers, reviewers and journals can all rely on
          it.
        </p>
        <AppLinkButton href="/login">Tokenize your first paper</AppLinkButton>
      </section>

      <section className="grid gap-6 sm:grid-cols-3">
        {PromiseList.map(({ title, text }) => (
          <div key={title} className="flex flex-col gap-2 text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-primary">
              {title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {text}
            </p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
            One record, four problems solved
          </h2>
          <p className="text-muted-foreground">
            We start with the authors and grow the ecosystem around them.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {RoleList.map(
            ({ icon: Icon, role, status, painList, solutionList }) => (
              <Card key={role}>
                <CardContent className="flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-5" />
                      </span>
                      <h3 className="text-lg font-semibold">{role}</h3>
                    </span>
                    <Badge
                      variant={
                        status === "Available now" ? "default" : "outline"
                      }
                    >
                      {status}
                    </Badge>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      The problem
                    </span>
                    <ul className="flex flex-col gap-1.5">
                      {painList.map((pain) => (
                        <li
                          key={pain}
                          className="text-sm leading-relaxed text-muted-foreground"
                        >
                          {pain}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col gap-2 rounded-lg bg-primary/5 p-3">
                    <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                      How Paper3 solves it
                    </span>
                    <ul className="flex flex-col gap-1.5">
                      {solutionList.map((solution) => (
                        <li key={solution} className="flex gap-2 text-sm">
                          <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                          {solution}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ),
          )}
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-center text-2xl font-semibold tracking-tight">
          For students: three steps to your proof
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {StepList.map(({ icon: Icon, title, text }, index) => (
            <Card key={title}>
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground">
                    Step {index + 1}
                  </span>
                </div>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {ModeList.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-3 rounded-lg border p-4">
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
      </section>

      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
            Powered by proven technology
          </h2>
          <p className="text-muted-foreground">
            Open technology, so the proof does not depend on us.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {StackList.map(({ name, text }) => (
            <div
              key={name}
              className="flex flex-col gap-1 rounded-lg border p-4"
            >
              <h3 className="font-semibold text-primary">{name}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-center gap-4 rounded-xl border bg-muted/40 p-8 text-center">
        <FileCheck2 className="size-8 text-primary" />
        <h2 className="text-2xl font-semibold tracking-tight">
          Someone publishes your work later? Show the record.
        </h2>
        <p className="max-w-2xl leading-relaxed text-muted-foreground">
          The PDF record shows the fingerprint of your paper, who its authors
          are and when it was registered, with a QR code to check each step on
          the blockchain. Anyone can verify it without an account.
        </p>
        <AppLinkButton href="/login">
          Create your first collection
        </AppLinkButton>
        <p className="text-xs text-muted-foreground">
          Paper3 runs on Solana devnet, a test network. Papers are uploaded to
          public storage, so anyone with the link can read them.
        </p>
      </section>
    </div>
  );
}
