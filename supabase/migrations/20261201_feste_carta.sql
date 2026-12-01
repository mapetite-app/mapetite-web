-- Migration: "Anche alla carta" (docs/autonomia/PROPOSTE.md, proposta 103), 1/12/2026.
-- Il titolare di un locale verificato, nel modulo "Menu delle feste" (proposta 90), dice se nei giorni del menu si può
-- ordinare anche alla carta. null = non detto (la scheda non dice niente, mai dedotto). Scrive solo il server
-- (/api/ristoratore/serate, chiave di servizio) dopo il controllo del titolare. Idempotente, solo aggiunta, nessun dato toccato.
alter table public.places add column if not exists feste_carta boolean;
