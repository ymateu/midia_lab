-- Rode UMA vez se você já executou o schema.sql antes da inclusão dos intervalos.
-- A grade agora tem 9 blocos (índices 0 a 8) em vez de 11.
--
-- ATENÇÃO: os números dos horários mudaram. Reservas de teste feitas com a grade
-- antiga ficariam com o horário errado. Se só existem reservas de teste, apague-as:
--   delete from public.reservas;

alter table public.reservas drop constraint if exists reservas_slot_inicio_check;
alter table public.reservas drop constraint if exists reservas_slot_fim_check;

alter table public.reservas
  add constraint reservas_slot_inicio_check check (slot_inicio between 0 and 8),
  add constraint reservas_slot_fim_check check (slot_fim between 0 and 8);
