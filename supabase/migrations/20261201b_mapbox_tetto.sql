-- Migration: tetto mensile alle aperture della mappa Mapbox (Lorenzo, 1/12/2026).
-- A novembre 65.000 aperture (quasi tutte dai test su localhost) hanno superato le 50.000 gratuite: 91,50 $ addebitati.
-- Mapbox non ha un tetto di spesa, quindi lo teniamo noi: ogni apertura della mappa passa da /api/mapbox/apertura,
-- che chiama mapbox_apertura(). Sotto il tetto conta e risponde "via libera"; al tetto risponde "pausa" e l'app
-- non apre più la mappa fino al 1° del mese dopo (mese UTC, come la fatturazione Mapbox).
-- Tetto fisso 45.000 (margine sotto le 50.000 gratuite). Lorenzo, 1/12: "fisso, non si tocca; si modifica solo se
-- lo dico io". Un trigger rifiuta ogni cambio del tetto (e ogni mese nuovo con un tetto diverso) a meno che nella
-- stessa transazione non ci sia il permesso esplicito, da usare SOLO su richiesta scritta di Lorenzo, per quel mese:
--   begin; set local mapetite.tetto_lorenzo = 'si'; update public.mapbox_uso set tetto = 60000 where mese = '2026-12'; commit;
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

create or replace function public.mapbox_uso_tetto_fisso()
returns trigger
language plpgsql
as $$
begin
  if coalesce(current_setting('mapetite.tetto_lorenzo', true), '') = 'si' then
    return new;
  end if;
  if tg_op = 'INSERT' and new.tetto <> 45000 then
    raise exception 'Tetto Mapbox fisso a 45.000: lo cambia solo Lorenzo';
  end if;
  if tg_op = 'UPDATE' and new.tetto is distinct from old.tetto then
    raise exception 'Tetto Mapbox fisso a 45.000: lo cambia solo Lorenzo';
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Il conteggio Mapbox non si cancella';
  end if;
  return coalesce(new, old);
end;
$$;
drop trigger if exists mapbox_uso_tetto_fisso on public.mapbox_uso;
create trigger mapbox_uso_tetto_fisso before insert or update or delete on public.mapbox_uso
  for each row execute function public.mapbox_uso_tetto_fisso();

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
