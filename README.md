<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logos/paper3-logo-dark.svg" />
  <img src="public/logos/paper3-logo-light.svg" alt="Paper3" width="220" />
</picture>

### Student research, draft by draft, owned on Solana.

Paper3 turns every version of a student's paper into a digital certificate (a Metaplex Core NFT).
It proves **who** wrote it, **which version** it is and **when** it was published, and lets the authors **sell** it.

<br />

![Solana](https://img.shields.io/badge/Solana-devnet-9945FF?logo=solana&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![Anchor](https://img.shields.io/badge/Anchor-paper3__split-2B2B2B)
![Metaplex Core](https://img.shields.io/badge/Metaplex-Core-E04E39)
![Squads](https://img.shields.io/badge/Squads-multisig-000000)
![Privy](https://img.shields.io/badge/Privy-Google%20login-6A5ACD)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)

</div>

---

## The problem

Students write research for months, but:

- 🕵️ **Someone publishes the idea first**, and the student can't prove it was theirs.
- 🤝 **Co-authorship is only a promise** until the credit is disputed.
- 💸 **The research earns its authors nothing.**

## What Paper3 does

| | |
|---|---|
| 🧾 **Prove** | Every version gets an NFT with a date from the Solana blockchain. The record is public and nobody can edit it. |
| 👥 **Co-author for real** | In a team, every co-author approves each version with their own wallet (a Squads multisig) before it is minted. |
| 🔍 **Trust without asking** | A SHA-256 fingerprint of the PDF lives in the NFT's metadata. Anyone can check the file with one command. |
| 📄 **Download your proof** | A provenance record PDF lists every version, author, approval and transaction, with a QR code for each one. |
| 💵 **Sell** | Each major version has a price in USD. Payments go to an on-chain pot that splits the earnings equally between the authors. |

**No crypto knowledge needed:** students log in with Google, and Privy creates a Solana wallet for them.

---

## How it works

### 1. Create a collection

A collection is a research line. It can be **solo** (one student) or a **team** (2 or more students).

```mermaid
flowchart LR
    A[Student logs in<br/>with Google] --> B{Solo or team?}
    B -- Team --> C[Squads multisig<br/>with every member]
    B -- Solo --> D
    C --> D[Metadata JSON<br/>to Pinata]
    D --> E["One transaction:<br/>Core collection mint<br/>+ paper3_split pot"]
    E --> F[(Supabase)]
```

The collection NFT and its revenue pot are created **in the same transaction**, so a collection never exists without a place to receive payments. In a team, the Squads vault is the collection's update authority, so no single member can mint in its name.

### 2. Publish a version

Each paper is a version: `v1.0`, `v1.1`, `v2.0`, and so on.

- A **major** (`v1.0`, `v2.0`) is a milestone and has its own price. A **minor** (`v1.1`) is a free update to that major.
- A buyer pays for a major and reads its newest minor for 60 days.

```mermaid
flowchart LR
    P[PDF] --> H[SHA-256<br/>fingerprint]
    H --> S[Unique SVG image<br/>from the hash]
    S --> J[Asset JSON<br/>to Pinata]
    J --> M{Solo or team?}
    M -- Solo --> N[Mint the Core asset<br/>in the collection]
    M -- Team --> Q[Squads proposal]
    Q --> V[Every member<br/>approves]
    V --> X[Creator executes:<br/>the vault mints it]
```

### 3. Get paid

`paper3_split` is our Anchor program. Buyers pay USDC into the collection's vault, and **any member can call `withdraw`** to split the vault equally between all the authors.

Earnings are never stored in a database. They are read from the chain: `vault balance + pot.total_withdrawn`.

---

## Built with Solana

| Piece | What we use it for |
|---|---|
| **Metaplex Core** (Umi) | One NFT per collection and one per version, with the version, fingerprint and authors in its metadata |
| **Squads** (`@sqds/multisig-kit`) | Team collections: proposals, approvals by every co-author and execution by the vault |
| **`paper3_split`** (Anchor) | Revenue pot per collection: `create_pot` and `withdraw`, with an equal split |
| **Solana Kit** + Codama | One typed client for RPC, tokens and our program (`client.paper3Split`) |
| **Privy** | Google login and an embedded Solana wallet that signs every transaction |
| **Pinata** | Metadata JSON, the fingerprint images and the PDFs |
| **Supabase** | Users, collections, members, versions and approvals, accessed only from server actions |

**`paper3_split` on devnet:** [`GXerem7cUu6MYn1cF773U6RpDsPBd2w7AS8AnhsuxqER`](https://explorer.solana.com/address/GXerem7cUu6MYn1cF773U6RpDsPBd2w7AS8AnhsuxqER?cluster=devnet)

| Instruction | Accounts | Errors |
|---|---|---|
| `create_pot(collection, mode, members)` | `Pot` PDA + USDC vault | `InvalidSoloMembers`, `InvalidTeamSize`, `CreatorNotMember`, `DuplicateMember` |
| `withdraw()` | `Withdrawal` | `NotAMember`, `NothingToWithdraw` |

---

## Check a paper yourself

Paper3 never asks you to trust it. With the PDF in hand:

```bash
shasum -a 256 paper.pdf
```

Compare the result with the fingerprint in the NFT's metadata, then open the mint transaction in the Solana Explorer to see the date and the owner. The provenance record PDF has a QR code for every transaction.

---

## Roadmap

| | Who | Status |
|---|---|---|
| 🎓 | **Students**: collections, versions, team approvals, provenance PDF, prices | ✅ Available now |
| 💳 | **Buyers**: pay a major's price and read it for 60 days | 🔜 After the MVP |
| 🏦 | **Cash out**: withdraw from the pot, then USDC to soles (PEN) in a Peruvian bank account with Pollar | 🔜 Next |
| 🧐 | **Reviewers**: paid reviews that point to one exact version | 🔜 After the MVP |
| 📚 | **Journals**: submissions with proof of authorship and date | 📅 Q3 |

### Honest limits of this MVP

- It runs on **devnet**, which can be reset. The record only proves ownership on mainnet.
- PDFs are on **Pinata's public network**. Readers get a read-only viewer (no download or print button, no text selection), but that only hides the easy ways: the file still reaches the browser, so anyone who opens the Network tab can save it, and anyone with the Pinata link can read it. After the MVP the PDFs move behind a server route that checks the purchase, and the pages may be served as images.
- Buying and withdrawing are on-chain (`paper3_split`), but the app has no working screens for them yet. "My purchases" and its reader use mocked data.
- Server actions don't verify the Privy token yet.

---

## Run it locally

```bash
git clone https://github.com/cnerylozada/paper3.git
cd paper3
npm install
```

Create a `.env` file:

```bash
NEXT_PUBLIC_PRIVY_APP_ID=   # Privy app with Google login and Solana embedded wallets
SUPABASE_URL=
SUPABASE_SECRET_KEY=        # server only, never exposed to the browser
PINATA_JWT=
PINATA_GATEWAY=
```

Set up the database and start the app:

```bash
npx supabase db push --remote
npm run dev                  # http://localhost:3000
```

Your wallet needs some devnet SOL to pay the fees: [faucet.solana.com](https://faucet.solana.com).

---

<div align="center">

Built for **dev3pack** 🇵🇪

</div>
