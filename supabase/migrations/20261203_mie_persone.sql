-- Seguaci e seguiti toccabili + "Persone che potresti conoscere" (Blocco 1, passo 3 — Lorenzo 2/12, "la parte social").
-- Solo aggiunta: una funzione di lettura, nessuna tabella o dato toccato.
--
-- Privacy (come miei_amici e /privacy, "Profilo pubblico e amici"):
--   - di chi mi segue o seguo, nome e @nome solo se ha il profilo pubblico oppure siamo amici (ci seguiamo a vicenda);
--   - gli altri, con il profilo privato, tornano senza id né nome: la pagina li conta soltanto ("2 con il profilo privato");
--   - i suggeriti sono solo profili pubblici, seguiti da qualcuno che seguo, mai chi ho nascosto (utenti_nascosti);
--   - i suggeriti partono SOLO da chi seguo e ha il profilo pubblico (revisore 3/12: contare anche i privati faceva
--     capire chi seguono i profili privati); "tramite" è sempre il nome di una di loro.

create or replace function public.mie_persone()
returns table (
  gruppo text,          -- 'seguace' | 'seguito' | 'suggerito'
  id uuid,              -- null per i privati che non sono amici
  handle text,
  display_name text,
  is_public boolean,
  io_seguo boolean,
  mi_segue boolean,
  in_comune int,        -- suggeriti: quante persone che seguo lo seguono
  tramite text,         -- suggeriti: il nome di una di loro (solo profili pubblici)
  quando timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (select auth.uid() as uid),
  seguo as (select f.followed_id as id, f.created_at from follows f, me where f.follower_id = me.uid),
  mi_seguono as (select f.follower_id as id, f.created_at from follows f, me where f.followed_id = me.uid),
  vis as (
    -- chi posso nominare: profilo pubblico con @nome, oppure amico (ci seguiamo a vicenda)
    select p.id,
           (p.is_public and p.handle is not null) as pub,
           (exists (select 1 from seguo s where s.id = p.id) and exists (select 1 from mi_seguono m where m.id = p.id)) as amico,
           p.handle, nullif(trim(p.display_name), '') as display_name
    from profiles p
    where p.id in (select id from seguo union select id from mi_seguono)
  ),
  seguaci as (
    select 'seguace'::text as gruppo,
           case when v.pub or v.amico then m.id end as id,
           case when v.pub then v.handle end as handle,
           case when v.pub or v.amico then v.display_name end as display_name,
           coalesce(v.pub, false) as is_public,
           exists (select 1 from seguo s where s.id = m.id) as io_seguo,
           true as mi_segue,
           0 as in_comune, null::text as tramite, m.created_at as quando
    from mi_seguono m left join vis v on v.id = m.id
    order by m.created_at desc
    limit 300
  ),
  seguiti as (
    select 'seguito'::text,
           case when v.pub or v.amico then s.id end,
           case when v.pub then v.handle end,
           case when v.pub or v.amico then v.display_name end,
           coalesce(v.pub, false),
           true,
           exists (select 1 from mi_seguono m where m.id = s.id),
           0, null::text, s.created_at
    from seguo s left join vis v on v.id = s.id
    order by s.created_at desc
    limit 300
  ),
  suggeriti as (
    select 'suggerito'::text,
           q.id, q.handle, nullif(trim(q.display_name), ''), true, false,
           exists (select 1 from mi_seguono m where m.id = q.id),
           count(distinct b.follower_id)::int,
           min(coalesce(nullif(trim(t.display_name), ''), '@' || t.handle)),
           max(b.created_at)
    from follows b
    join seguo s on s.id = b.follower_id
    join profiles q on q.id = b.followed_id and q.is_public and q.handle is not null
    join profiles t on t.id = b.follower_id and t.is_public and t.handle is not null
    cross join me
    where q.id <> me.uid
      and not exists (select 1 from seguo s2 where s2.id = q.id)
      and not exists (select 1 from utenti_nascosti n where n.user_id = me.uid and n.nascosto_id = q.id)
    group by q.id, q.handle, q.display_name
    order by count(distinct b.follower_id) desc, max(b.created_at) desc
    limit 12
  )
  select * from seguaci
  union all select * from seguiti
  union all select * from suggeriti;
$$;

revoke all on function public.mie_persone() from public, anon;
grant execute on function public.mie_persone() to authenticated;
