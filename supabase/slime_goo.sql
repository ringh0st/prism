-- Slime Merge goo for real money: three packs sold through the same checkout and webhooks as the Lumipals
-- diamonds (create-checkout, stripe-webhook, lemonsqueezy-webhook; see PAYMENTS.md, "Slime Merge goo").
-- Run after economy.sql. Safe to run again.
--
-- A goo pack is a row of diamond_packs with goo and no diamonds. grant_purchase adds the goo to the buyer's row
-- of slime_goo_bought, a running total; the game reads that total and adds what it hasn't seen yet to the goo on
-- the device (src/purchases.js in the slime-merge repository). refund_purchase takes it back.

alter table public.diamond_packs add column if not exists goo integer not null default 0;
alter table public.diamond_packs drop constraint if exists diamond_packs_diamonds_check;
alter table public.diamond_packs drop constraint if exists diamond_packs_something_check;
alter table public.diamond_packs add constraint diamond_packs_something_check check (diamonds >= 0 and goo >= 0 and diamonds + goo > 0);

-- The packs: €0.99, €4.99 and €9.99 (the prices live in Stripe; their ids are set as in PAYMENTS.md).
insert into public.diamond_packs (id, diamonds, goo) values
  ('goo-1000', 0, 1000),
  ('goo-6000', 0, 6000),
  ('goo-13000', 0, 13000)
on conflict (id) do update set diamonds = excluded.diamonds, goo = excluded.goo;

-- Each player's goo bought so far (a running total, lowered by refunds). Written only by grant_purchase and
-- refund_purchase; a player reads their own.
create table if not exists public.slime_goo_bought (
  user_id uuid primary key references auth.users (id) on delete cascade,
  goo integer not null default 0 check (goo >= 0),
  updated_at timestamptz not null default now()
);
alter table public.slime_goo_bought enable row level security;
drop policy if exists "Read own goo bought" on public.slime_goo_bought;
create policy "Read own goo bought" on public.slime_goo_bought for select using (auth.uid() = user_id);
revoke insert, update, delete on public.slime_goo_bought from anon, authenticated;

-- The purchase functions that credit and refund goo. The same as in economy.sql (a test keeps them the same), here
-- too so this file alone brings an existing database up to date.
create or replace function public.grant_purchase(
  p_order_id text, p_user_id uuid, p_pack_id text, p_amount_cents integer, p_currency text, p_provider text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_diamonds integer;
  v_goo integer;
begin
  select diamonds, goo into v_diamonds, v_goo from public.diamond_packs where id = p_pack_id;
  if v_diamonds is null then
    raise exception 'Unknown pack %', p_pack_id;
  end if;
  insert into public.purchases (id, user_id, provider, pack_id, diamonds, amount_cents, currency)
  values (p_order_id, p_user_id, p_provider, p_pack_id, v_diamonds, p_amount_cents, p_currency)
  on conflict (id) do nothing;
  if not found then
    return false; -- already processed (webhooks can be delivered twice)
  end if;
  if v_diamonds > 0 then
    update public.profiles set diamonds = diamonds + v_diamonds where id = p_user_id;
  end if;
  -- A Slime Merge goo pack: the goo bought goes on the player's Slime ledger (slime_goo.sql), which the game reads.
  if v_goo > 0 then
    insert into public.slime_goo_bought (user_id, goo) values (p_user_id, v_goo)
    on conflict (user_id) do update set goo = public.slime_goo_bought.goo + excluded.goo, updated_at = now();
  end if;
  return true;
end;
$$;

create or replace function public.refund_purchase(p_order_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_purchase public.purchases;
  v_goo integer;
begin
  update public.purchases set status = 'refunded', updated_at = now()
    where id = p_order_id and status = 'paid'
    returning * into v_purchase;
  if not found then
    return false;
  end if;
  update public.profiles set diamonds = greatest(0, diamonds - v_purchase.diamonds) where id = v_purchase.user_id;
  select goo into v_goo from public.diamond_packs where id = v_purchase.pack_id;
  if v_goo > 0 then
    update public.slime_goo_bought set goo = greatest(0, goo - v_goo), updated_at = now() where user_id = v_purchase.user_id;
  end if;
  return true;
end;
$$;

revoke all on function public.grant_purchase(text, uuid, text, integer, text, text) from public, anon, authenticated;
revoke all on function public.refund_purchase(text) from public, anon, authenticated;
grant execute on function public.grant_purchase(text, uuid, text, integer, text, text) to service_role;
grant execute on function public.refund_purchase(text) to service_role;
