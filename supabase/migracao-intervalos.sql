-- Rode UMA vez se você já executou o schema.sql antes desta atualização.
-- A grade agora tem 12 blocos (índices 0 a 11): 9 aulas e 3 intervalos reserváveis.
--
-- ATENÇÃO: os números dos horários mudaram. Reservas de teste feitas com a grade
-- antiga ficariam com o horário errado. Se só existem reservas de teste, apague-as:
--   delete from public.reservas;

alter table public.reservas drop constraint if exists reservas_slot_inicio_check;
alter table public.reservas drop constraint if exists reservas_slot_fim_check;

alter table public.reservas
  add constraint reservas_slot_inicio_check check (slot_inicio between 0 and 11),
  add constraint reservas_slot_fim_check check (slot_fim between 0 and 11);
