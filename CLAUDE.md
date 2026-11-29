# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev     # dev server on http://localhost:3000
npm run build   # production build
npm run lint    # eslint
npx tsc --noEmit  # typecheck (no script for it)
```

There is no test runner configured.

## Architecture

Next.js App Router dapp (React 19, Tailwind v4, shadcn/ui) that (**Paper3**, for tokenizing intellectual property) runs on **Solana devnet**. Users log in with Google through Privy, which creates an embedded Solana wallet; balances are read, SOL is transferred, Metaplex Core NFTs are minted, Squads multisigs are created and read, and an Anchor program (`favorites`) is called. Routes: `/` (home), `/login`, `/dashboard`, `/dashboard/[userId]/collections/create`, `/dashboard/[userId]/collections/[collectionId]` (detail), `/dashboard/[userId]/collections/[collectionId]/assets/create/{solo,team}`, `/dashboard/[userId]/my-purchases` and `/dashboard/[userId]/my-purchases/[purchaseId]` (the reader), `/marketplace`, `/marketplace/collections/[collectionId]` and `/marketplace/collections/[collectionId]/[major]` (public; `[major]` is `v1`, `v2`...), the API route `POST /api/collections/[collectionId]/majors/[major]/purchase` (x402), `/favorites`. `proxy.ts` guards `/dashboard` and `/favorites`. Next.js here is a newer version than most training data; check `node_modules/next/dist/docs/` before using Next APIs (see AGENTS.md).

### The Kit client is the center of the app

`lib/solana.ts` builds one module-level client with `createClient().use(...)` from `@solana/kit` plugins, and exports `AppClient` (its type). Plugin order matters: `walletSigner` must come before `solanaDevnetRpc` because the RPC plugin requires a payer. The client exposes `client.rpc`, `client.system`, `client.token`, `client.favorites` (the Codama-generated program plugin, see below), and `client.payer`/`client.identity` (the connected wallet's signer, not used in practice).

`components/providers/SolanaKitProvider.tsx` (`"use client"`) publishes that client with `ClientProvider` from `@solana/react`; `app/layout.tsx` wraps everything in `PrivySVMProvider` > `SolanaKitProvider` and renders `MainHeader` (`components/mainHeader/`). Components read the client with `useClient<AppClient>()`. The client reference must stay stable (module scope).

### Privy owns the wallet

Login and the wallet come from Privy (`components/providers/PrivySVMProvider.tsx`): `loginMethods: ["google"]`, an embedded Solana wallet created on login. Read it with `usePrivy()` (`ready`, `authenticated`, `login`, `logout`) and `useWallets()` from `@privy-io/react-auth/solana` (`wallets[0].address`). `ready` means Privy finished restoring the session; `authenticated` is only meaningful once `ready` is true.

Kit's `walletSigner` is still in `lib/solana.ts` (the RPC plugin needs a payer on the client) but nothing connects through it, so **`client.payer` is not the user's wallet**. Build transactions with `createNoopSigner(address(wallet.address))` as the source and fee payer, then send with Privy's `useSignAndSendTransaction()` (`components/dashboard/TransferSOLForm.tsx`). The flow in every form is the same: build the transaction message with the wallet as fee payer, `compileTransaction`, encode with `getTransactionEncoder()` into a `Uint8Array`, `signAndSendTransaction({ transaction, wallet, chain: "solana:devnet" })`, and turn `result.signature` (a `Uint8Array`) into a string with `getBase58Decoder().decode(...)`. If the transaction also needs signatures from new keypairs (a collection, a multisig create key), sign only with those before sending; Privy adds the wallet signature (`NFT101`, `CreateSquad`).

Privy needs its own RPC for every chain it signs on: `solana.rpcs` in `PrivySVMProvider`, and pass `chain: "solana:devnet"` when signing, or it defaults to mainnet and fails ("No RPC configuration found" / "error preparing your transaction"). `@solana-program/memo` is in `package.json` only because Privy needs it: `@privy-io/react-auth/solana` imports it internally and declares it as a peer dependency, so npm doesn't install it. Without it Next fails with `Module not found: Can't resolve '@solana-program/memo'` on any page that loads Privy's Solana hooks. Our code never imports it; don't remove it.

### Fetching with `useRequest` (`@solana/react`)

`const { data, status, refresh } = useRequest(source)` works like TanStack Query: it fetches on mount, exposes `data` / `status` (`"fetching"`, `"error"`, ...) / `refresh()`, and **refetches whenever `source` changes identity**. A new `source` on every render means an endless refetch loop, so always memoize it.

**Which hook?** Count the calls:

- **One RPC call → `useMemo`.** Memoize the request object: `useMemo(() => client.rpc.getBalance(address), [client, address])` (`components/Balance.tsx`).
- **Several calls (chained or over a list) → `useCallback`.** Memoize an async function: `useCallback(() => Promise.all(...), [client, walletAddress])`; if it must be `null` while the wallet is disconnected, use `useMemo(() => walletAddress ? () => Promise.all(...) : null, [...])` (`useRequest(null)` is disabled) (`fetchOwnerBalances` in `components/dashboard/TokenBalances.tsx`).

Rules for both:
- The dependency array is the refetch trigger: list everything the request reads (`client`, the wallet address). Module-level constants like `MINTS` don't need to be listed.
- The function closes over the `useClient()` client, so don't pass `client` as a param.
- Get the Privy wallet with `useWalletAddress()` (`components/hooks.tsx`). Hooks can't run after an early return, so pass `null` to `useRequest` while `wallet` is null and `return noWalletFallback` after the hooks.

Installed `@solana/react` types differ from its README in places (e.g. `useTrackedData` field names); trust the `.d.ts` files.

### Token balances

`components/dashboard/TokenBalances.tsx` derives each ATA with `findAssociatedTokenPda` from `@solana-program/token`, using `mintAccount.programAddress` (fetched via `client.token.accounts.mint.fetch`) as the token program. This works for both classic Token and Token-2022 mints without installing `@solana-program/token-2022`. The plugin returns raw base units, so amounts are formatted with `formatTokenAmount` using the mint's decimals. The mint list (`MINTS`) is hardcoded in the file.

`TokenBalances` is a single component rendered on the dashboard. An ATA address can always be derived but its account may not exist, so it reads token accounts with `fetchMaybe` and shows `0` when `exists` is false (`fetch` would throw and break the whole `Promise.all`). `client.token` does not expose Token-2022 metadata (`name`, `symbol`, `uri`); read it with `client.rpc.getAccountInfo(mint, { encoding: "jsonParsed" })` (the `tokenMetadata` extension) or `@solana-program/token-2022`.

`useWalletAddress()` is built on Privy (`usePrivy` + `useWallets`) and returns `{ wallet, noWalletFallback }`: `wallet` is the Privy wallet (use `wallet.address`; it is a plain `string`, wrap with `address(...)` for Kit) and is null until Privy is `ready`, authenticated and has a wallet. `noWalletFallback` is a "Connect your wallet" hint. Components that need a connected wallet do `if (!wallet) return noWalletFallback;` (after their hooks). Used by every component that needs the wallet (`TransferSOLForm`, `WelcomeUser`, `NFT101`, `CreateSquad`, `Read`/`Write` in `components/favorites/`).

### Metaplex Core and Squads

- **Metaplex Core** (`components/dashboard/NFT101.tsx`) uses Umi: `createUmi(rpc).use(mplCore())`, with the wallet as a no-op identity (`signerIdentity(createNoopSigner(publicKey(wallet.address)))`) and `generateSigner` for the new collection/asset accounts. `.add()` chains builders into one transaction; `buildAndSign(umi)` signs only with the new keypairs, then `umi.transactions.serialize(...)` goes to Privy. Metadata JSON (image, attributes) is uploaded to Pinata and its URL is the `uri`; the on-chain `name` must match the JSON's `name`.
- **Umi and Kit are different libraries with incompatible types**: Umi calls need Umi's `publicKey`/`createNoopSigner`, Kit calls need Kit's `address`/`createNoopSigner`. Mixing them gives TS2345. `@metaplex-foundation/umi` is imported but only a transitive dependency.
- **Squads** uses `@sqds/multisig-kit` (the Kit version of `@sqds/multisig`, no web3.js). It is a 0.x release: keep the version pinned. PDAs and instruction builders are async; signer fields accept an `Address` (becomes a no-op signer for Privy) or a real signer. `CreateSquad` creates a multisig with `multisigCreateV2` and signs the random `createKey` locally with `partiallySignTransaction([createKeySigner.keyPair], tx)`. The multisig PDA is the squad's id (not the create key); the vault (`getVaultPda`, index 0) holds funds and signs only inside vault transactions. `LeadMember` has console-logging buttons that read a multisig with `multisig.accounts.fetchMultisig`.
- **Squads proposal flow** (`CreateProposal`, `VoteProposals`, `ExecuteProposals`, `TransactionSigners` in `components/dashboard/`, not yet rendered on the dashboard page): they share a hardcoded `MULTISIG_PDA`. Proposals have no on-chain list: read `squad.transactionIndex`, derive each `getProposalPda`, and load them with `fetchAllMaybeProposal`. `proposal.approved` lists the members who approved (the proof of who signed); `TransactionSigners` finds the Squads instruction in an execution transaction (`vaultTransactionExecute` accounts: `[multisig, proposal, transaction, member]`) and compares the squad's members with who approved or executed.
- **Off-chain metadata templates** live in `docs/metadata/{solo,team}/{collection,asset}.json` (placeholders in `<...>`). Everything in them is public; the private PDF's Pinata CID must never appear there. The asset `image` is an SVG generated from the PDF's SHA-256 hash and uploaded to public Pinata. `share` and `License` are intentionally left out.

### Supabase and server actions

- `lib/supabase.ts` is a **server-only** client (`@supabase/supabase-js`, typed with `lib/database.types.ts`). It uses `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (no `NEXT_PUBLIC_` vars; the secret key bypasses RLS, so never import it from a `"use client"` file). Login is Privy, not Supabase Auth, so tables have RLS on with no policies and `revoke all from anon, authenticated`: only server actions touch the DB.
- Server actions live in `server/` (`"use server"` files, e.g. `server/users.ts`). Check `{ error }` from every query and map Postgres codes (`23505` unique violation) to friendly messages. DB column types live in `server/models/*` (e.g. `CollectionField = Enums<"collection_field">`); reuse them and `Constants.public.Enums` from the generated types instead of redefining.
- Schema is in `supabase/migrations/`: `users`, `collections`, `collection_members` (many to many, `is_creator` flag; list a user's collections and role by querying from `collection_members`, because embedding `collections` from `users` is ambiguous with `collections.creator_id`), `assets` (one row per version of a collection, `unique (collection_id, version)`), `asset_approvals` (team mode: one row per member and asset with the approval tx signature), and the `collection_field` / `collection_mode` / `asset_document_type` / `asset_language` enums. Push with `npx supabase db push --remote` (the CLI defaults to the local Docker stack). A pushed migration is never re-run if edited: add a new one. Regenerate types with `npx supabase gen types typescript --project-id vlzlcfsmxeutzxmaeyez --schema public > lib/database.types.ts`.
- `saveUser` runs inside `useLogin({ onComplete })` in `ConnectWalletButton`, then `getUserIdByWallet` and `router.replace(`/dashboard/${userId}`)`. The `[userId]` in the dashboard urls is the `users.id` (uuid), not the wallet; `useUserId()` (`components/hooks.tsx`) reads it on the client. Do the save and redirect there, not in an effect on `authenticated`: the Google OAuth redirect unmounts the button first.
- **Known gap:** server actions trust client input (no Privy token verification, no membership check yet).

### Collections (create flow)

Route `/dashboard/[userId]/collections/create` renders `CreateCollectionForm` (`components/collections/create/`): a `RadioCardGroup` for solo/team mode, then `SoloCollectionForm` or `TeamCollectionForm`, plus `CollectionSummary`. Zod schemas are only in `components/collections/create/schemas.ts`; constants (limits, field list) are in `models.ts` next to it. Limits follow the NFT: name at most 32 bytes (UTF-8, `byteLength`), uri at most 200 chars; description (max 400) is off-chain only. Each collection has a `field` (enum) and 1-5 `keywords`, saved as Field/Keywords attributes in the Pinata JSON (`server/pinata/utils.ts`, `topicAttributes`). Pinata uploads are server actions in `server/pinata/`; never print `PINATA_JWT`. `saveCollection` (`server/collections.ts`) stores the collection and its members after minting (both forms call it; the team form creates the Squad first with `createSquad`, which returns `{ signature, multisigPda }`). `getCollectionListByMember(userId)` lists the collections a user created or co-authors, and `components/collections/list/MyCollectionList` renders them as `CollectionCard`s on the dashboard. **Revenue vault:** every collection has a pot of the `paper3_split` program (`lib/programs/paper3_split`, `client.paper3Split`), whose USDC vault receives what buyers pay. Both forms create it in the same transaction as the collection mint (`getCreatePotInstruction` in `create/onchain/splitPot.ts`, a Kit instruction turned into a Umi one and passed to `mintCollection` as `extraInstruction`). The pot's seed is the collection's Supabase id as 16 bytes, so the form generates the id (`crypto.randomUUID()`) before and `saveCollection` inserts the row with it and `revenue_vault` (not null). The earned amount is never stored: read it from the chain (vault balance + `pot.total_withdrawn`). `cacheComponents` is off (Vercel kept failing on `usePathname` and `params` without `Suspense`).

### Assets (publish a version)

Each asset is a version (`v1.0`, `v1.1`, `v2.0`...) of a collection; only the creator publishes. Solo is built (`components/assets/create/solo/SoloAssetForm.tsx`); team (`TeamAssetForm`, `team/onchain/{metaplex,squads}.ts`) creates a Squads proposal instead of minting: the asset's address is the vault transaction's ephemeral signer, the vault (index 0, the team collection's update authority) mints it on execution, and `saveTeamAsset` stores the row with `proposal_tx_signature`, `transaction_index`, `proposal_pda` and a null `mint_tx_signature` (`nft_address` is already the reserved address; the account only exists after the mint). Approvals live in `components/assets/approvals/`: on a team collection's detail page `TeamApprovalList` lists the unminted versions (`getPendingAssetListByCollection`) with each member's status; `ApproveProposalButton` calls `approveProposal` (`onchain/squads.ts`, Squads `proposalApprove`, signed by Privy) and then the `saveAssetApproval` server action inserts the signature in `asset_approvals` (a row exists only after a member approves). `ExecuteProposalButton` (only the creator sees it, enabled once every member approved) calls `executeProposal` (`vaultTransactionExecute`, the vault mints the asset; the same transaction first sends 0.005 SOL from the creator to the vault, which pays the asset's rent and has no SOL of its own) and then `saveAssetMint` sets `mint_tx_signature`, which moves the version out of the pending list. `AssetVersionList` shows an unminted version as a minimal row ("Not minted yet") and takes the major's title from its newest minted version. `MemberList` shows the squad permissions (creator: Initiate, Vote, Execute; others: Vote) in team collections, derived from `is_creator`, not read on-chain. **Price:** only a major (`v1.0`, `v2.0`...) has a price, `assets.price_usd` (`numeric(10,2)`, default 1.00, null for minors; migration `20261128030000_assets_price.sql`). The form asks for it only when the version is a major (`AssetForm`, `isValidPrice` in `components/assets/utils.ts`, limits in `models.ts`), `saveAsset` validates it and stores null for a minor, and it can't be changed after publishing. A buyer pays the major's price and reads its latest minor for 60 days, so the marketplace must read the price from the major's `.0` row, not from the latest version. The version rule lives in app code, not the DB: no assets means `v1.0`, otherwise the next major or a minor on the latest major (`components/assets/version.ts`, rechecked in `saveSoloAsset`; `unique (collection_id, version)` guards races). The submit flow, in order: hash the PDF (SHA-256) → upload the hash SVG to Pinata → upload the asset JSON → mint the Core asset inside the collection (`mintAssetInCollection`, `createV2` with the collection address) → upload the PDF → `saveSoloAsset`. Pinata files of one collection share a group, named `${version}-image.svg`, `${version}-asset.json`, `${version}-paper.pdf` so versions never collide. **The PDF is uploaded to Pinata's public network** (anyone with the link can read it); `PublishNotes` says so. The PDF goes through a server action, so `next.config.ts` raises `experimental.serverActions.bodySizeLimit` to 26 MB (PDF max is 25 MB). Nothing is rolled back if the PDF upload or the save fails after the mint. A team collection must have the vault as update authority (`updateAuthority: vaultPda` at creation): one created before that fails on execute with Core error `NoApprovals` (0x1a) and has to be created again.

### Marketplace and purchases

The marketplace is public (`server/marketplace.ts`, `components/marketplace/`): the list, and a collection page that shows each major with its price (from the major's `.0` row) and the version a buyer reads. `CollectionAbout` (`components/collections/detail/`) is shared with the dashboard collection page. Buying is a very simple x402 (`app/api/collections/[collectionId]/majors/[major]/purchase/route.ts`, `UnlockMajorButton` on the major page `/marketplace/collections/[collectionId]/[major]`): POST without `X-PAYMENT` answers 402 with `accepts` (USDC to the collection's `revenue_vault`, the major's `.0` price); the buyer's wallet sends a `transferChecked` (`components/marketplace/onchain/payMajor.ts`, the buyer pays the SOL fee, no facilitator; it first checks the buyer has the USDC and some SOL, because Privy's popup only says "Something went wrong") and POSTs again with `X-PAYMENT` (base64 JSON, `payload.signature`); `payTo` is the pot's USDC vault (a token account whose authority is the pot PDA, so only `withdraw` moves the money; `paper3_split` has no pay instruction, a plain transfer is the payment); the route reads the transaction (`jsonParsed`), checks the fee payer is the buyer and the vault got at least the price, and inserts the purchase. An active purchase is returned without charging. The `purchases` table (migration `20261128040000_create_purchases_table.sql`: buyer, collection, `major` number, `paid_usd`, `tx_signature` unique, `expires_at` = 60 days) `server/purchases.ts` reads it (`getPurchaseList`, `getPurchaseToRead`). Access is derived from `expires_at` (`daysLeft`, `isActive`), never stored; a buyer reads the newest minted version of the major, an expired purchase can be bought again (a new row) and is a 404 in the reader. `components/my-purchases/`: `PurchaseCard`, `AccessLegend`, and the reader (`PdfReader` loads `PdfViewer` with `ssr: false`; `PdfViewer` uses `react-pdf` with the worker set in the same module). **The viewer is read-only, not secure:** one page on a canvas, no download or print button (`print:hidden`), no text layer, no right click, but the browser still receives the file, and the Pinata url (`assets.file_uri`) is sent to it for now. After the MVP: private Pinata, a server route that verifies the Privy token (`proxy.ts` only checks the cookie exists) and the purchase, maybe pages as images. Never return `file_uri` outside that route once it exists. `cacheComponents` is off, so pages can read `params` without `Suspense`.

### Withdraw and cash out (Pollar)

A member takes their share with `withdrawMyShare` (`components/collections/detail/onchain/withdraw.ts`, `paper3_split` `withdraw`; `WithdrawButton` in `VaultBalance`). Their share is `(vault + total_withdrawn) / n - me.withdrawn`. The transaction starts with `CreateAssociatedTokenIdempotent` for the member's USDC account, and the member pays the rent of the `Withdrawal` record.

`CashOutDialog` (`components/cash-out/`, a shadcn `Dialog`) opens from the dashboard (below `TokenBalances`) and after a withdrawal. It turns USDC into soles (PEN) in a Peruvian bank account with Pollar's off-ramp (Server API, `https://server.api.pollar.xyz/v3`, docs at docs.pollar.xyz). Every call is a server action in `server/pollar.ts`, because `POLLAR_API_KEY` (`sec_testnet_...`, devnet sandbox) is a server-only secret: never import it from a client file or print it. Pollar names the student with our `users.id` (`x-pollar-external-user-id`) and their Privy wallet is linked as an EXTERNAL wallet, so each leg is a transaction they sign. Responses are `{ content, code, success }`; the actions return `Result<T> = { ok: true; data } | { ok: false; error }` because production hides thrown messages.

The flow: `getCashOutQuote` (links the wallet, quotes OFFRAMP PEN / BANK_TRANSFER / PE) -> `AmountForm` (1 to 100 USDC) -> `PayeeForm` (the fields Pollar asks for in `requiredFields`, restricted: CCI is exactly 20 digits) -> `createCashOutOrder` -> `OrderProgress` polls `getCashOutOrder` at `nextPollAfter` (no webhooks) -> the SIGNATURE action is signed from a click (`onchain/signLeg.ts`) and sent with `signCashOutLeg`. Gotchas:
- `signLeg` decodes by the payload's `encoding`: `solana-v0-json` carries `unsignedTransaction` in **hex**; `solana-cctp-json` and `solana-wire-base64` are base64. The full signed transaction goes back in the same format.
- Sign with `showWalletUIs: false`: Privy's popup can't simulate the transaction (Pollar's fee payer hasn't signed it).
- A lapsed signature is not a failure: Pollar issues a new `pendingAction`, and the old `actionId` returns `409 SDK_RAMPS_ACTION_STALE`. `signCashOutLeg` maps it to a message and `OrderProgress` reads the order again.
- Pollar dashboard setup: Features > Cash in and out on; Wallets > Settings > Solana enabled; Countries and methods > Peru > Bank transfer > Sell; External wallet signing enabled by the Pollar team.
- Sandbox: Circle's devnet USDC (`4zMMC9sr...`), 3.7 PEN per USDC minus 2%, fake bank accounts. "Magic" USDC cents trigger outcomes: .13 error, .66 refunded, .77 expired.
- Constants are in `components/cash-out/models.ts`, the Zod schema in `schemas.ts`.

### Documents (provenance record PDF)

`components/documents/` builds the provenance record of a collection (any member downloads it from the detail page with `CollectionHistoryButton`). `getCollectionHistory` (`server/history.ts`) returns the collection, its authors (name and a masked email; the full email never leaves the server) and its minted versions with the approvals, and reads the paper's SHA-256 from the NFT's public JSON (it is not in Supabase). The button then reads each transaction's block time and slot from the chain (`getTxInfoMap`; the block time is the date that counts, not `created_at`), derives vault 0 (`getVaultAddress`), makes a QR per signature and address (`getQr`, `qrcode`, it encodes the explorer url) and renders `CollectionHistoryDocument` with `@react-pdf/renderer`, imported on click. A team version is owned by vault 0; the co-authors are linked to it by their approval transactions on the proposal.

The layout follows the example records (`paper3-provenance-{solo,team}-EXAMPLE.pdf`): header, summary box, authors, research record (collection and, in team mode, squad and vault 0), then a timeline with one card per version (fingerprint, asset id, owner, and in team mode a co-authorship box with the proposal PDA and one `TxBlock` per proposal, approval and mint). Every `TxBlock` has a QR, the full signature as a link and the slot; a transaction the RPC cannot find is shown in red as "Not found", never as confirmed. Not in the PDF because we don't store it: ORCID and page count; there is no verify page yet, so the checking steps only give the `shasum -a 256` command. Authors without a name show their shortened wallet. Devnet can be reset, so this record only proves ownership on mainnet. The `proposal_pda` column comes from migration `20261128020000_assets_proposal_pda.sql` (push it with `npx supabase db push --remote`).

### Common components

`components/commons/` holds our own form building blocks; use them directly, without wrappers: `AppButton` (`loading`), `AppTextInput`, `AppTextArea` (both with an `aside` slot for `CantChangeBadge` / `LengthCounter`), `AppChipGroup`, `AppKeywordsInput`, `RadioCardGroup`, `StatusAlert` (`variant` success or warning), `BackLink`, `FormField`. Page headers belong in the page, not in the form component. Run prettier only on specific files, never on `components/ui` (shadcn).

### Adding an Anchor program with Codama

Each program lives in `lib/programs/<name>/` (`idl.json`, `codama.json`, and the `generated/` output, which is never edited by hand). Run from the project root, in this order:

1. Put the Anchor IDL at `lib/programs/<name>/idl.json`.
2. Create the config. The argument is where the **config** is written (never the IDL path). Answer the prompts like this:
   ```sh
   npx codama init lib/programs/<name>/codama.json
   ```
   - IDL path: `./lib/programs/<name>/idl.json` (from the project root).
   - Presets: select only **JavaScript** (deselect Rust).
   - Any folder prompt for the generated package: `lib/programs/<name>` (it ends up in `args`; step 3 replaces it anyway).
3. **Edit the generated `codama.json` before running anything.** `init` only writes the IDL path from the prompt and `"args": ["<package folder>"]`, so `run` would create `src/generated` and a `package.json`. Change it to:
   ```json
   {
     "idl": "idl.json",
     "before": [],
     "scripts": {
       "js": {
         "from": "@codama/renderers-js",
         "args": [".", { "generatedFolder": "lib/programs/<name>/generated", "syncPackageJson": false }]
       }
     }
   }
   ```
   `idl` is resolved relative to the config file's folder (`init` writes it relative to the project root, so running without this edit fails with "Cannot access IDL"); `args` and `generatedFolder` are relative to the project root.
4. Generate the client. Always pass `--config` (the CLI only looks for a root `codama.json` by default), and re-run it whenever the IDL changes:
   ```sh
   npx codama run js --config lib/programs/<name>/codama.json
   ```
5. Register the plugin in `lib/solana.ts` (`.use(<name>Program())`, after the other plugins). Call it as `client.<name>.instructions.<instruction>(...)` (see `components/favorites/Write.tsx`). The IDL's `address` is baked into the generated code, so the program must be deployed there on devnet.

## Conventions and gotchas

- `@/*` maps to the project root (`@/components/...`, `@/lib/...`).
- `tsconfig` targets ES2017, so **bigint literals (`1n`) don't compile**; use `BigInt(...)`.
- shadcn style is `base-nova` (built on `@base-ui/react`, not Radix): polymorphic buttons use the `render` prop, not `asChild`. `cn` comes from `lib/utils.ts`, which re-exports it from the `cn` package (the shadcn default; keep it).
- App-specific helpers (`shortenAddress`, `formatSol`, `formatTokenAmount`) live in `components/utils.ts`, separate from shadcn's `lib/utils.ts`.
- `HeaderActions` shows a Login link to `/login` (which renders `ConnectWalletButton`, the Privy login modal) or, when logged in, the Dashboard link and wallet pill with a logout button.
- Transaction forms (`TransferSOLForm`, `NFT101`, `CreateSquad`, `Write`) use plain `useState` + `try/catch` (`signature`, `error`, `isSending`); `TransactionSuccess` shows the explorer link. Forms with inputs use `react-hook-form` + `zod`.
- Wallet icons are data URIs, hence the `eslint-disable @next/next/no-img-element` comments on `<img>`.
