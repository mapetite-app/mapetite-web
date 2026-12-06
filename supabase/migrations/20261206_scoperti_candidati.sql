-- «Scoperti su Mapetite» in home (src/lib/scoperti.ts): prima la home leggeva fino a 50.000 righe di saved_places a
-- ogni apertura e contava in Node. Qui il conteggio lo fa il database: solo i posti vicini al centro della città,
-- salvati senza lucchetto da almeno p_min persone diverse (privacy: con una sola si capirebbe di chi è la lista),
-- esclusi i 👎 «Non fa per me» e i posti che chi guarda ha già (anche quelli col lucchetto). Solo aggiunta.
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
    and not (coalesce(s.tags, '{}'::text[]) @> array['Non fa per me']::text[])
    and (p_user is null or s.user_id <> p_user)
    and p.lat between p_lat - p_d and p_lat + p_d
    and p.lng between p_lng - p_d * 1.4 and p_lng + p_d * 1.4
    and (p_user is null or not exists (
      select 1 from public.saved_places m where m.user_id = p_user and m.place_id = s.place_id
    ))
  group by s.place_id
  having count(distinct s.user_id) >= greatest(p_min, 2)
  order by s.place_id -- ordine neutro (revisore 6/12): il taglio a 1.500 non premia i posti più salvati
  limit 1500
$$;

-- Solo il server (chiave di servizio): dal telefono non si chiama.
revoke all on function public.scoperti_candidati(uuid, double precision, double precision, double precision, int) from public, anon, authenticated;
grant execute on function public.scoperti_candidati(uuid, double precision, double precision, double precision, int) to service_role;
