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

### 3. Buy a major (x402) and get paid

A buyer opens a major on the marketplace and clicks **Unlock**. Buying follows [x402](https://x402.org): the server answers `402 Payment Required` with what to pay, the buyer pays, and the request is sent again with the proof.

```mermaid
sequenceDiagram
    actor B as Buyer
    participant A as Paper3 API
    participant V as Collection vault<br/>(paper3_split)
    B->>A: POST /api/collections/:id/majors/:major/purchase
    A-->>B: 402 · accepts: price in USDC, payTo = vault
    B->>V: USDC transfer (signed with Privy)
    B->>A: same POST + X-PAYMENT (tx signature)
    A->>A: read the tx on chain: buyer signed it,<br/>vault got at least the price
    A-->>B: 200 · purchaseId → the reader
```

The USDC goes **straight into the collection's vault**, a token account owned by the `paper3_split` pot: no author, and not Paper3, can take it out except through the program. The buyer reads the newest minor of that major for 60 days, and a purchase that is still active is never charged again. On devnet the buyer's wallet needs some devnet USDC and a little SOL, because it pays the transaction fee (the app says which one is missing before opening the wallet).

`paper3_split` is our Anchor program. **Any member can call `withdraw`** to split the vault equally between all the authors.

Earnings are never stored in a database. They are read from the chain: `vault balance + pot.total_withdrawn`. A student sees their share on the collection page and withdraws it to their own wallet with one click.

### 4. Cash out to soles with Pollar

A student in Peru doesn't want USDC, they want **soles in their bank account**. [Pollar](https://docs.pollar.xyz)'s off-ramp turns the withdrawn USDC into PEN by bank transfer.

```mermaid
sequenceDiagram
    actor S as Student
    participant A as Paper3 (server actions)
    participant P as Pollar Server API
    participant W as Privy wallet
    S->>W: Withdraw my share (paper3_split)
    S->>A: Cash out 10 USDC
    A->>P: Link the wallet (EXTERNAL, Solana)
    A->>P: Quote USDC → PEN, bank transfer, Peru
    P-->>S: You get S/ 36.26, valid 15 min
    S->>A: Bank details (fields Pollar asks for)
    A->>P: Create the order
    P-->>S: A transaction to sign
    S->>W: Sign (not send)
    W-->>A: Signed transaction
    A->>P: Submit the signature
    P->>P: Pays the fee, sends it, pays the soles
    A->>P: Poll at nextPollAfter until completed
```

- **No Pollar login and no new wallet.** The student keeps their Privy wallet. Paper3 links it to Pollar as an external wallet (`PUT /v3/ramps/customers/wallets/SOLANA`) and names the student with our own user id (`x-pollar-external-user-id`).
- **The secret key never reaches the browser.** Every Pollar call is a server action (`server/pollar.ts`).
- **The bank form is built by Pollar.** Paper3 shows the `requiredFields` of the quote, so a new country or bank needs no code change.
- **The student only signs.** Pollar adds its fee payer and sends the transaction, so the student needs no SOL for the cash out.
- **One modal.** "Cash out to soles" opens from the dashboard, and right after a withdrawal. Only Peruvian bank accounts (CCI, 20 digits) are accepted for now.
- **A lapsed signature doesn't break the order.** If the student signs too late, Pollar builds a new transaction (`409 SDK_RAMPS_ACTION_STALE` for the old one) and Paper3 reads the order again, so the student signs the new one.
- **On devnet** it runs on the Pollar Sandbox: Circle's devnet USDC, 1 to 100 USDC per order, and a simulated bank transfer (any account number works).

Where to look: `server/pollar.ts` (the Pollar calls), `components/cash-out/` (the modal, the forms and the signing) and `components/collections/detail/onchain/withdraw.ts` (the `paper3_split` withdraw).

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
| **Pollar** (Server API, ramps) | Off-ramp: USDC on Solana to soles (PEN) in a Peruvian bank account |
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
| 💳 | **Buyers**: pay a major's price in USDC (x402) and read it for 60 days | ✅ On devnet |
| 🏦 | **Cash out**: withdraw from the pot, then USDC to soles (PEN) in a Peruvian bank account with Pollar | ✅ On devnet (Pollar Sandbox) |
| 🧐 | **Reviewers**: paid reviews that point to one exact version | 🔜 After the MVP |
| 📚 | **Journals**: submissions with proof of authorship and date | 📅 Q3 |

### Honest limits of this MVP

**Next up: secure the PDFs.** It is the main thing left; the rest of the list can wait.

- It runs on **devnet**, which can be reset. The record only proves ownership on mainnet.
- PDFs are on **Pinata's public network**. Readers get a read-only viewer (no download or print button, no text selection), but that only hides the easy ways: the file still reaches the browser, so anyone who opens the Network tab can save it, and anyone with the Pinata link can read it. After the MVP the PDFs move behind a server route that checks the purchase, and the pages may be served as images.
- Buying is a very simple x402 without a facilitator: the buyer sends the USDC transfer and pays its SOL fee, and the server only verifies it on chain.
- The cash out uses Pollar's sandbox: the bank transfer is simulated.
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
POLLAR_API_KEY=             # sec_testnet_... (server only), with Pollar Sandbox on in Ramps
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
