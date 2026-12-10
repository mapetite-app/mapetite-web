-- «Gemme» senza i posti suggeriti dal primo accesso (10/12, minore lasciato dal revisore della proposta 130).
-- I posti tenuti da «Comincia da questi 3» li ha scelti Mapetite, non la persona: non sono sue scoperte. Contano solo
-- quando ci è stata davvero («Già visitato»). Solo vista: nessun dato toccato.
create or replace view public.scopritori_pubblici as
select
  p.id,
  p.handle,
  p.display_name,
  (select count(*) from public.saved_places s join public.places pl on pl.id = s.place_id
     where s.user_id = p.id and pl.poco_conosciuto and not s.solo_per_me and not (coalesce(s.tags, '{}') && p.raccolte_private)
       and not (s.suggerito and not ('Già visitato' = any (coalesce(s.tags, '{}')))))::int as gemme,
  (select count(*) from public.saved_places s join public.places pl on pl.id = s.place_id
     where s.user_id = p.id and pl.poco_conosciuto and 'Già visitato' = any (coalesce(s.tags, '{}')) and not s.solo_per_me and not (coalesce(s.tags, '{}') && p.raccolte_private))::int as gemme_provate
from public.profiles p
where p.is_public and p.handle is not null;

revoke all on public.scopritori_pubblici from anon, authenticated;
grant select on public.scopritori_pubblici to anon, authenticated;
