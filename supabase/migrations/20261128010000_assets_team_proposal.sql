-- Team mode: the asset is stored when its Squads proposal is created, before
-- it is minted. The mint signature is filled in when the proposal is executed
alter table public.assets alter column mint_tx_signature drop not null;

-- Index of the Squads vault transaction (and proposal) of the asset. Team only
alter table public.assets add column transaction_index bigint;

alter table public.assets add constraint assets_team_proposal_check
  check ((proposal_tx_signature is null) = (transaction_index is null));
