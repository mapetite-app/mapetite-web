-- Proposta 122 "Chiedi agli amici" (7/12/2026): una domanda ("Cena con i miei il 26, zona Prati, niente di caro")
-- mandata con un link su WhatsApp; chi apre il link risponde senza account con un nome e un posto: uno dei suoi
-- salvati (UUID del catalogo "places", se ha Mapetite) oppure il nome scritto a mano più un link facoltativo.
-- Chi ha chiesto vede tutte le risposte in una pagina e salva i posti in un tocco.
--
-- Cosa si salva (termini Google 3.2.3(b) "No Caching"): la domanda scritta da chi chiede, il nome e la riga scritti
-- da chi risponde, l'UUID del catalogo per i posti scelti dalla mappa, il nome del posto scritto a mano e un link
-- incollato (solo Google Maps, Instagram, TikTok, TheFork). Niente dati Google copiati qui.
--
-- Accesso: RLS accesa SENZA policy e tabelle revocate ad anon e authenticated, come voti_gruppo: legge e scrive
-- solo il server con la chiave di servizio. Tetti atomici nelle funzioni: 10 domande in 24 ore per persona,
-- 40 risposte per domanda, 3 risposte per telefono. Dopo 30 giorni domanda e risposte si cancellano.
-- Idempotente. Nessun dato esistente toccato.

create table if not exists public.domande_amici (
  id          uuid primary key default gen_random_uuid(),
  codice      text not null,
  creato_da   uuid not null references auth.users (id) on delete cascade,
  nome        text,
  testo       text not null,
  created_at  timestamptz not null default now(),
  constraint domande_amici_codice_format check (codice ~ '^[A-Za-z0-9]{16,32}$'),
  constraint domande_amici_testo check (char_length(btrim(testo)) between 3 and 160),
  constraint domande_amici_nome check (nome is null or char_length(nome) <= 40)
);
create unique index if not exists domande_amici_codice_key on public.domande_amici (codice);
create index if not exists domande_amici_creato_idx on public.domande_amici (creato_da, created_at desc);
create index if not exists domande_amici_created_idx on public.domande_amici (created_at);

create table if not exists public.domande_risposte (
  id           uuid primary key default gen_random_uuid(),
  domanda_id   uuid not null references public.domande_amici (id) on delete cascade,
  rispondente  text not null,
  nome         text not null,
  posto        uuid references public.places (id) on delete cascade,
  posto_nome   text,
  link         text,
  nota         text,
  created_at   timestamptz not null default now(),
  constraint domande_risposte_rispondente check (rispondente ~ '^[A-Za-z0-9_-]{16,64}$'),
  constraint domande_risposte_nome check (char_length(btrim(nome)) between 1 and 30),
  constraint domande_risposte_posto check (posto is not null or char_length(btrim(coalesce(posto_nome, ''))) between 2 and 80),
  constraint domande_risposte_link check (link is null or (char_length(link) <= 300 and link ~ '^https://')),
  constraint domande_risposte_nota check (nota is null or char_length(nota) <= 140)
);
create index if not exists domande_risposte_domanda_idx on public.domande_risposte (domanda_id, created_at);

alter table public.domande_amici enable row level security;
alter table public.domande_risposte enable row level security;
revoke all on public.domande_amici, public.domande_risposte from anon, authenticated;

-- Nuova domanda: al massimo p_tetto nelle ultime 24 ore per persona (lucchetto per persona). Pulisce le domande
-- con più di 30 giorni. Ritorna l'id, oppure null se il tetto è raggiunto.
create or replace function public.crea_domanda_amici(p_utente uuid, p_codice text, p_nome text, p_testo text, p_tetto int)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
  v_id uuid;
begin
  delete from public.domande_amici where created_at < now() - interval '30 days';
  perform pg_advisory_xact_lock(12212, hashtext(p_utente::text));
  select count(*) into n from public.domande_amici
  where creato_da = p_utente and created_at >= now() - interval '24 hours';
  if n >= p_tetto then
    return null;
  end if;
  insert into public.domande_amici (codice, creato_da, nome, testo)
    values (p_codice, p_utente, nullif(btrim(p_nome), ''), btrim(p_testo))
    returning id into v_id;
  return v_id;
end $$;

-- Una risposta. Esiti: 'ok', 'nessuno' (codice inesistente o scaduto), 'piena' (p_tetto risposte),
-- 'troppe' (già p_per_telefono risposte da questo telefono), 'doppia' (stesso posto già dato da questo telefono).
create or replace function public.rispondi_domanda_amici(p_codice text, p_rispondente text, p_nome text, p_posto uuid, p_posto_nome text, p_link text, p_nota text, p_tetto int, p_per_telefono int)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.domande_amici%rowtype;
  n int;
begin
  select * into d from public.domande_amici where codice = p_codice for update;
  if not found or d.created_at < now() - interval '30 days' then return 'nessuno'; end if;
  select count(*) into n from public.domande_risposte where domanda_id = d.id;
  if n >= p_tetto then return 'piena'; end if;
  select count(*) into n from public.domande_risposte where domanda_id = d.id and rispondente = p_rispondente;
  if n >= p_per_telefono then return 'troppe'; end if;
  if exists (
    select 1 from public.domande_risposte
    where domanda_id = d.id and rispondente = p_rispondente
      and ((p_posto is not null and posto = p_posto) or (p_posto is null and lower(btrim(posto_nome)) = lower(btrim(p_posto_nome))))
  ) then return 'doppia'; end if;
  insert into public.domande_risposte (domanda_id, rispondente, nome, posto, posto_nome, link, nota)
    values (d.id, p_rispondente, btrim(p_nome), p_posto, nullif(btrim(coalesce(p_posto_nome, '')), ''), p_link, nullif(btrim(coalesce(p_nota, '')), ''));
  return 'ok';
end $$;

revoke all on function public.crea_domanda_amici(uuid, text, text, text, int) from public, anon, authenticated;
revoke all on function public.rispondi_domanda_amici(text, text, text, uuid, text, text, text, int, int) from public, anon, authenticated;
grant execute on function public.crea_domanda_amici(uuid, text, text, text, int) to service_role;
grant execute on function public.rispondi_domanda_amici(text, text, text, uuid, text, text, text, int, int) to service_role;

-- Revisore 7/12: con "on delete set null" la cancellazione di un locale violava domande_risposte_posto. Ora cascade
-- (anche sulla tabella già creata).
alter table public.domande_risposte drop constraint if exists domande_risposte_posto_fkey;
alter table public.domande_risposte add constraint domande_risposte_posto_fkey foreign key (posto) references public.places (id) on delete cascade;
