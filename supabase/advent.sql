-- Lumipals' December lantern village: a house for every day of December, each opened once with its gift.
-- Run in Supabase → SQL Editor AFTER gifts.sql (and themed_shop.sql). Safe to run more than once.
-- Gifts must match ADVENT_GIFTS in src/game/advent.js (a test checks).

alter table public.profiles
  add column if not exists advent_year integer,
  add column if not exists advent_opened integer[] not null default '{}';

-- One day's gift (1 = 1 December). Items already owned become 40 sparks each.
create or replace function public._advent_gift(p_day integer)
returns jsonb
language sql
immutable
as $$
  select case p_day
    when 1 then '{"sparks": 15}'::jsonb
    when 2 then '{"sparks": 15, "helper": "hint"}'::jsonb
    when 3 then '{"sparks": 20}'::jsonb
    when 4 then '{"sparks": 15, "helper": "lens"}'::jsonb
    when 5 then '{"sparks": 20}'::jsonb
    when 6 then '{"sparks": 15, "items": ["outfit:earmuffs"]}'::jsonb
    when 7 then '{"sparks": 40, "isBig": true}'::jsonb
    when 8 then '{"sparks": 20, "helper": "spareMoves"}'::jsonb
    when 9 then '{"sparks": 20}'::jsonb
    when 10 then '{"sparks": 20, "helper": "hint"}'::jsonb
    when 11 then '{"sparks": 25}'::jsonb
    when 12 then '{"sparks": 15, "items": ["outfit:snowScarf"]}'::jsonb
    when 13 then '{"sparks": 25, "helper": "steadyHand"}'::jsonb
    when 14 then '{"sparks": 50, "isBig": true}'::jsonb
    when 15 then '{"sparks": 25}'::jsonb
    when 16 then '{"sparks": 20, "helper": "lens"}'::jsonb
    when 17 then '{"sparks": 25}'::jsonb
    when 18 then '{"sparks": 20, "items": ["decor:snowman"]}'::jsonb
    when 19 then '{"sparks": 25, "helper": "autoturn"}'::jsonb
    when 20 then '{"sparks": 30}'::jsonb
    when 21 then '{"sparks": 60, "isBig": true}'::jsonb
    when 22 then '{"sparks": 25, "helper": "headStart"}'::jsonb
    when 23 then '{"sparks": 30}'::jsonb
    when 24 then '{"sparks": 20, "items": ["decor:iceLantern"]}'::jsonb
    when 25 then '{"sparks": 30, "helper": "spareMoves"}'::jsonb
    when 26 then '{"sparks": 30}'::jsonb
    when 27 then '{"sparks": 30, "helper": "hint"}'::jsonb
    when 28 then '{"sparks": 35}'::jsonb
    when 29 then '{"sparks": 30, "helper": "lens"}'::jsonb
    when 30 then '{"sparks": 40}'::jsonb
    when 31 then '{"sparks": 100, "diamonds": 1, "items": ["outfit:iceCrown", "decor:snowCabin"], "isBig": true, "isLast": true}'::jsonb
  end;
$$;

-- The days this account opened this December: { year, opened }.
create or replace function public.my_advent()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('year', p.advent_year, 'opened', to_jsonb(p.advent_opened))
  from public.profiles p
  where p.id = public._require_user();
$$;

-- Opens one house: any December day up to the player's today, once.
create or replace function public.claim_advent_day(p_date date, p_day integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := public._require_user();
  v_profile public.profiles;
  v_year integer := extract(year from p_date)::integer;
  v_opened integer[];
  v_gift jsonb;
  v_sparks integer;
  v_helper text;
  v_extra integer := 0;
  v_item text;
  v_items jsonb := '[]'::jsonb;
begin
  -- Allow for time zones: the player's "today" is within a day of the server's.
  if p_date < current_date - 1 or p_date > current_date + 1 or extract(month from p_date) <> 12
     or p_day is null or p_day < 1 or p_day > extract(day from p_date) then
    raise exception using message = 'That house isn’t ready yet.';
  end if;
  select * into v_profile from public.profiles where id = v_user for update;
  v_opened := case when v_profile.advent_year = v_year then v_profile.advent_opened else '{}' end;
  if p_day = any (v_opened) then
    raise exception using message = 'That house is already lit.';
  end if;

  v_gift := public._advent_gift(p_day);
  v_sparks := (v_gift ->> 'sparks')::integer;
  for v_item in select jsonb_array_elements_text(coalesce(v_gift -> 'items', '[]'::jsonb)) loop
    if (split_part(v_item, ':', 1) = 'outfit' and split_part(v_item, ':', 2) = any (v_profile.pal_accessories))
       or (split_part(v_item, ':', 1) = 'decor' and split_part(v_item, ':', 2) = any (v_profile.grove_items)) then
      v_sparks := v_sparks + 40;
    elsif split_part(v_item, ':', 1) = 'outfit' then
      update public.profiles set pal_accessories = array_append(pal_accessories, split_part(v_item, ':', 2)) where id = v_user;
      v_items := v_items || jsonb_build_object('type', 'outfit', 'id', split_part(v_item, ':', 2));
    else
      update public.profiles set grove_items = array_append(grove_items, split_part(v_item, ':', 2)) where id = v_user;
      v_items := v_items || jsonb_build_object('type', 'decor', 'id', split_part(v_item, ':', 2));
    end if;
  end loop;

  v_helper := v_gift ->> 'helper';
  update public.profiles set
    sparks = sparks + v_sparks,
    diamonds = diamonds + coalesce((v_gift ->> 'diamonds')::integer, 0),
    advent_year = v_year,
    advent_opened = array_append(v_opened, p_day)
  where id = v_user;
  if v_helper is not null then
    v_extra := public._give_helper(v_user, v_helper);
  end if;

  return public._economy_state(v_user) || jsonb_build_object(
    'advent', public.my_advent(),
    'gift', jsonb_build_object(
      'sparks', v_sparks + v_extra,
      'helper', case when v_extra > 0 then null else v_helper end,
      'diamonds', coalesce((v_gift ->> 'diamonds')::integer, 0),
      'items', v_items,
      'isBig', coalesce(v_gift -> 'isBig', 'false'::jsonb),
      'isLast', coalesce(v_gift -> 'isLast', 'false'::jsonb)
    )
  );
end;
$$;

revoke all on function public._advent_gift(integer) from public, anon, authenticated;
revoke all on function public.my_advent() from public, anon;
grant execute on function public.my_advent() to authenticated;
revoke all on function public.claim_advent_day(date, integer) from public, anon;
grant execute on function public.claim_advent_day(date, integer) to authenticated;
