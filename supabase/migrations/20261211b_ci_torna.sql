-- Proposta 134 «Ci torna» (11/12): sul profilo pubblico e in Amici, i posti dove una persona è tornata 2 volte o più
-- («↻ 3 volte», la colonna saved_places.visite dei «posti fissi»). Solo aggiunta, nessun dato toccato:
-- - profiles.mostra_ritorni (acceso di default): «Mostra i posti dove torno» in Impostazioni, spento = 0 per tutti;
-- - salvati_pubblici con una colonna in più IN FONDO (create or replace view lo permette): visite, solo se provato
--   (tag «Già visitato»), 2 o più e con l'interruttore acceso; altrimenti 0. Mai la data delle visite.
-- Le altre regole della vista restano uguali (niente lucchetto, niente «Non fa per me», niente raccolte private).
alter table public.profiles add column if not exists mostra_ritorni boolean not null default true;

create or replace view public.salvati_pubblici as
select
  s.user_id,
  p.handle,
  p.display_name,
  s.place_id,
  array_remove(coalesce(s.tags, '{}'), 'Non fa per me') as tags,  -- MAI la nota né consigliato_da
  s.created_at,
  pl.name,
  pl.category,
  pl.address,
  pl.lat,
  pl.lng,
  pl.google_place_id,
  (case when p.mostra_ritorni and s.visite >= 2 and 'Già visitato' = any (coalesce(s.tags, '{}')) then s.visite else 0 end)::int as visite
from public.saved_places s
join public.profiles p on p.id = s.user_id and p.is_public and p.handle is not null
join public.places pl on pl.id = s.place_id
where not ('Non fa per me' = any (coalesce(s.tags, '{}'))) and not s.solo_per_me
  and not (coalesce(s.tags, '{}') && p.raccolte_private);

revoke all on public.salvati_pubblici from anon, authenticated;
grant select on public.salvati_pubblici to anon, authenticated;
