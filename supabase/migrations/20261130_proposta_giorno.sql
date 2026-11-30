-- Migration: "Il martedì da noi" (docs/autonomia/PROPOSTE.md, proposta 101), 30/11/2026.
-- Il titolare di un locale verificato indica UN giorno della settimana (0 = domenica … 6 = sabato) con la sua proposta
-- (una voce di un elenco fisso: "pasta e vino", "menu fisso"…; il controllo è nell'app) e il prezzo a persona (1–200 €). La vede chi ha salvato il
-- locale in "Stasera dove andiamo?" quel giorno, e la scheda nel riquadro del titolare, con "dice il locale".
-- Dopo 56 giorni senza riconferma non si mostra più (controllo nell'app, sul campo proposta_at).
-- Non cambia l'ordine dei risultati. Scrive solo il server (/api/ristoratore/serate, chiave di servizio) dopo il
-- controllo del titolare, come feste_prezzo. Idempotente, solo aggiunta, nessun dato toccato.
alter table public.places add column if not exists proposta_giorno smallint;
alter table public.places add column if not exists proposta_testo text;
alter table public.places add column if not exists proposta_prezzo smallint;
alter table public.places add column if not exists proposta_at timestamptz;

alter table public.places drop constraint if exists places_proposta_check;
alter table public.places add constraint places_proposta_check check (
  (proposta_giorno is null and proposta_testo is null and proposta_prezzo is null and proposta_at is null)
  or (
    proposta_giorno between 0 and 6
    and char_length(proposta_testo) between 3 and 40
    and proposta_prezzo between 1 and 200
    and proposta_at is not null
  )
);
