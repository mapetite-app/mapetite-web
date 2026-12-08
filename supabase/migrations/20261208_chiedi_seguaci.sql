-- Proposta 126 "Giulia chiede" (8/12/2026): chi fa una domanda con "Chiedi agli amici" può farla vedere anche a chi
-- lo segue, nel feed di Amici. Consenso esplicito, spento di base: la colonna parte a false per tutte le domande.
-- Solo aggiunta di una colonna e di un indice: nessun dato esistente toccato. Idempotente.
alter table public.domande_amici add column if not exists visibile_seguaci boolean not null default false;
create index if not exists domande_amici_seguaci_idx on public.domande_amici (creato_da, created_at desc) where visibile_seguaci;
