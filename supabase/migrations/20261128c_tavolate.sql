-- Migration: "Per le tavolate" (docs/autonomia/PROPOSTE.md, proposta 95), 28/11/2026.
-- Il titolare di un locale verificato dice a tocco le regole per i gruppi: tavolate fino a N persone, caparra da N
-- persone in su (0 = niente caparra), disdetta senza costi fino a 24 / 48 / 72 ore prima. Si vede solo a chi organizza
-- una tavolata. Non cambia l'ordine dei risultati. Scrive solo il server (/api/ristoratore/serate, chiave di servizio)
-- dopo il controllo del titolare, come glutine_* e prezzo_*. Idempotente, solo aggiunta, nessun dato toccato.
alter table public.places add column if not exists tavolate_max smallint;
alter table public.places add column if not exists tavolate_caparra smallint;
alter table public.places add column if not exists tavolate_disdetta smallint;
alter table public.places add column if not exists tavolate_at timestamptz;

alter table public.places drop constraint if exists places_tavolate_check;
alter table public.places add constraint places_tavolate_check check (
  (tavolate_max is null or tavolate_max between 4 and 60)
  and (tavolate_caparra is null or tavolate_caparra = 0 or tavolate_caparra between 2 and 60)
  and (tavolate_disdetta is null or tavolate_disdetta in (24, 48, 72))
  and ((tavolate_max is null and tavolate_caparra is null and tavolate_disdetta is null) or tavolate_at is not null)
);
