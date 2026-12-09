-- Proposta 130 «Comincia da questi 3» (9/12, revisore separato): i posti tenuti dal primo accesso sono suggeriti da
-- Mapetite, non scoperti dalla persona. Non devono contare tra le «persone che l'hanno salvato» di «Scoperti»,
-- altrimenti ogni nuovo utente rinforza gli stessi 3 posti (premio alla popolarità, contro VISIONE.md).
-- Solo aggiunta: una colonna con default false e la funzione che la esclude.
alter table public.saved_places add column if not exists suggerito boolean not null default false;

create or replace function public.scoperti_candidati(
  p_user uuid,
  p_lat double precision,
  p_lng double precision,
  p_d double precision default 0.15,
  p_min int default 2
)
returns table (place_id uuid, persone int)
language sql
stable
security definer
set search_path = public
as $$
  select s.place_id, count(distinct s.user_id)::int as persone
  from public.saved_places s
  join public.places p on p.id = s.place_id
  where s.solo_per_me = false
    and s.suggerito = false
    and not (coalesce(s.tags, '{}'::text[]) @> array['Non fa per me']::text[])
    and (p_user is null or s.user_id <> p_user)
    and p.lat between p_lat - p_d and p_lat + p_d
    and p.lng between p_lng - p_d * 1.4 and p_lng + p_d * 1.4
    and (p_user is null or not exists (
      select 1 from public.saved_places m where m.user_id = p_user and m.place_id = s.place_id
    ))
  group by s.place_id
  having count(distinct s.user_id) >= greatest(p_min, 2)
  order by s.place_id
  limit 1500
$$;

revoke all on function public.scoperti_candidati(uuid, double precision, double precision, double precision, int) from public, anon, authenticated;
grant execute on function public.scoperti_candidati(uuid, double precision, double precision, double precision, int) to service_role;
