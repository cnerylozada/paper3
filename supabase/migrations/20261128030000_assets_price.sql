-- Price in dollars of a major version (v1.0, v2.0...). The students set it when
-- they publish the major and buyers pay it for the major's latest version, so
-- minors (v1.1, v1.2...) have no price (null)
alter table public.assets
  add column price_usd numeric(10, 2) default 1.00
  check (price_usd is null or price_usd >= 1);

-- The default also filled the versions that already exist: minors have none
update public.assets set price_usd = null where version not like '%.0';

-- The vault of the collection's revenue pot (paper3_split program), created
-- with the collection. It receives the money of all its majors, and the earned
-- amount is read from the chain, never stored
alter table public.collections add column revenue_vault text not null;
