-- Proposta 135 «Ci tornano» (11/12): in «Scoperti su Mapetite», per ogni posto anche quante persone diverse ci sono
-- tornate (visite >= 2, il «Ci sono tornato» di «I tuoi posti fissi»). Stesse regole di prima: niente lucchetto,
-- niente suggeriti del primo accesso, niente 👎. È un filtro e un'etichetta, non un ordine (VISIONE.md): l'ordine
-- resta neutro e il numero lo usa solo il telefono, sopra la soglia di 3 persone.
-- La colonna in più cambia il tipo restituito: la funzione si ricrea. Nessun dato toccato.
-- Nel frattempo (tra drop e create, stessa transazione) il codice ha già il ripiego del vecchio calcolo.
begin;
drop function if exists public.scoperti_candidati(uuid, double precision, double precision, double precision, int);

create function public.scoperti_candidati(
  p_user uuid,
  p_lat double precision,
  p_lng double precision,
  p_d double precision default 0.15,
  p_min int default 2
)
returns table (place_id uuid, persone int, tornati int)
language sql
stable
security definer
set search_path = public
as $$
  select s.place_id,
         count(distinct s.user_id)::int as persone,
         count(distinct s.user_id) filter (where s.visite >= 2 and 'Già visitato' = any (coalesce(s.tags, '{}'::text[])))::int as tornati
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
commit;
