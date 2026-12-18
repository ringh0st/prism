-- Slime Merge: 500 coins for signing in, once per account (the welcome screen and the "Keep your slimes safe" card
-- promise it). Run after slime_goo.sql. Safe to run again.
--
-- The gift goes onto the player's Slime ledger (slime_goo_bought), the same running total as coins bought, so the
-- game collects it like a purchase: once on every device (the save keeps what each device has seen).

create table if not exists public.slime_signin_gifts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  goo integer not null,
  given_at timestamptz not null default now()
);
alter table public.slime_signin_gifts enable row level security;
revoke all on public.slime_signin_gifts from anon, authenticated;

-- Gives the signed-in player their gift if they haven't had it. Returns the coins given now (0 if given before).
create or replace function public.claim_slime_signin_gift()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_goo constant integer := 500;
begin
  if v_user is null then
    raise exception 'Sign in first';
  end if;
  insert into public.slime_signin_gifts (user_id, goo) values (v_user, v_goo) on conflict (user_id) do nothing;
  if not found then
    return 0;
  end if;
  insert into public.slime_goo_bought (user_id, goo) values (v_user, v_goo)
  on conflict (user_id) do update set goo = public.slime_goo_bought.goo + excluded.goo, updated_at = now();
  return v_goo;
end;
$$;

revoke all on function public.claim_slime_signin_gift() from public, anon;
grant execute on function public.claim_slime_signin_gift() to authenticated;
