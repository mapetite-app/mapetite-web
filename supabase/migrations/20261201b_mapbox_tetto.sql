-- Migration: tetto mensile alle aperture della mappa Mapbox (Lorenzo, 1/12/2026).
-- A novembre 65.000 aperture (quasi tutte dai test su localhost) hanno superato le 50.000 gratuite: 91,50 $ addebitati.
-- Mapbox non ha un tetto di spesa, quindi lo teniamo noi: ogni apertura della mappa passa da /api/mapbox/apertura,
-- che chiama mapbox_apertura(). Sotto il tetto conta e risponde "via libera"; al tetto risponde "pausa" e l'app
-- non apre più la mappa fino al 1° del mese dopo (mese UTC, come la fatturazione Mapbox).
-- Tetto di default 45.000 (margine sotto le 50.000 gratuite). Per alzarlo solo in un mese, su decisione di Lorenzo:
--   update public.mapbox_uso set tetto = 60000 where mese = '2026-12';
-- Solo chiave di servizio (RLS accesa, nessuna policy). Idempotente, solo aggiunta.

create table if not exists public.mapbox_uso (
  mese text primary key,                       -- 'AAAA-MM' in UTC
  aperture integer not null default 0,
  tetto integer not null default 45000,
  aggiornato timestamptz not null default now()
);
alter table public.mapbox_uso enable row level security;
-- Dicembre 2026 parte dalle 705 aperture già contate da Mapbox il 1/12 (statistiche alle 21:00) prima del contatore.
insert into public.mapbox_uso (mese, aperture) values ('2026-12', 705) on conflict (mese) do nothing;

create or replace function public.mapbox_apertura()
returns table (aperture integer, tetto integer, pausa boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  m text := to_char(now() at time zone 'utc', 'YYYY-MM');
  r public.mapbox_uso;
begin
  insert into public.mapbox_uso (mese) values (m) on conflict (mese) do nothing;
  update public.mapbox_uso u
     set aperture = u.aperture + 1, aggiornato = now()
   where u.mese = m and u.aperture < u.tetto
  returning u.* into r;
  if found then
    return query select r.aperture, r.tetto, false;
    return;
  end if;
  select u.* into r from public.mapbox_uso u where u.mese = m;
  return query select r.aperture, r.tetto, true;
end;
$$;

revoke all on function public.mapbox_apertura() from public, anon, authenticated;
grant execute on function public.mapbox_apertura() to service_role;
