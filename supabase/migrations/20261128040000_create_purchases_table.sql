-- A buyer's purchase of a major version (v1, v2...) of a collection. It gives
-- access to the major's latest minted version until expires_at (60 days), and
-- the access is resolved at read time, so a purchase never points to a file.
-- Buying the same major again after it expired is a new row
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.users(id) on delete cascade,
  collection_id uuid not null references public.collections(id) on delete cascade,
  -- The major number: 2 is v2 (v2.0, v2.1...)
  major integer not null check (major >= 1),
  -- What the buyer paid, in dollars (USDC). The price of the major
  paid_usd numeric(10, 2) not null check (paid_usd >= 1),
  -- The signature of the payment transaction, the receipt on Solana
  tx_signature text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '60 days'
);

-- "My purchases" lists by buyer, newest first
create index purchases_buyer_id_idx on public.purchases (buyer_id, created_at desc);

-- Same as users: only the server (secret key) reads or writes
alter table public.purchases enable row level security;
revoke all on public.purchases from anon, authenticated;
