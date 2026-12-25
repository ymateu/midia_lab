-- =====================================================================
-- Mídia Reservas | esquema do banco (Supabase / Postgres)
-- Rode este arquivo inteiro uma vez em: Supabase > SQL Editor > New query
-- =====================================================================

create extension if not exists btree_gist;

-- ---------------------------------------------------------------------
-- 1) Só contas @nave.org.br podem existir no projeto
--    (a trava real fica aqui, no banco; o front-end só ajuda na tela)
-- ---------------------------------------------------------------------
create or replace function public.bloquear_email_externo()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if lower(coalesce(new.email, '')) not like '%@nave.org.br' then
    raise exception 'Somente contas @nave.org.br podem entrar.';
  end if;
  return new;
end;
$fn$;

drop trigger if exists bloquear_email_externo on auth.users;
create trigger bloquear_email_externo
  before insert on auth.users
  for each row execute function public.bloquear_email_externo();

-- Confere o e-mail do token de quem está chamando
create or replace function public.email_institucional()
returns boolean
language sql
stable
as $fn$
  select lower(coalesce(auth.jwt() ->> 'email', '')) like '%@nave.org.br';
$fn$;

-- ---------------------------------------------------------------------
-- 2) Administradores
--    Ninguém lê ou escreve nesta tabela pela API. Você gerencia pelo
--    SQL Editor ou pelo Table Editor do painel do Supabase.
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  email text primary key check (email = lower(email) and email like '%@nave.org.br')
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select exists (
    select 1 from public.admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$fn$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- 3) Reservas
--    Horários: 9 aulas de 50 min e 3 intervalos (09:10-09:30, 12:00-13:00 e
--    14:40-15:00), de 07:30 a 16:40, todos reserváveis: 12 blocos (0 a 11).
--    slot 0 = 07:30-08:20 ... slot 11 = 15:50-16:40 (lista em src/lib/slots.js)
--    Uma reserva ocupa de slot_inicio até slot_fim (inclusive).
-- ---------------------------------------------------------------------
create table if not exists public.reservas (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  solicitante_email text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  solicitante_nome  text not null default coalesce(auth.jwt() -> 'user_metadata' ->> 'full_name', ''),
  data              date not null,
  slot_inicio       integer not null check (slot_inicio between 0 and 11),
  slot_fim          integer not null check (slot_fim between 0 and 11),
  espaco            integer not null check (espaco in (1, 2)),
  pessoas           text not null check (char_length(btrim(pessoas)) between 1 and 500),
  materia           text not null check (char_length(btrim(materia)) between 1 and 80),
  professor         text not null check (char_length(btrim(professor)) between 1 and 120),
  observacoes       text check (observacoes is null or char_length(observacoes) <= 1000),
  status            text not null default 'pendente'
                    check (status in ('pendente', 'aprovada', 'recusada')),
  criado_em         timestamptz not null default now(),
  decidido_em       timestamptz,
  decidido_por      text,
  check (slot_fim >= slot_inicio),

  -- Impede dois pedidos (pendentes ou aprovados) no mesmo espaço, dia e horário.
  -- Quando uma reserva é recusada, o horário volta a ficar livre.
  constraint reservas_sem_conflito exclude using gist (
    espaco with =,
    data with =,
    int4range(slot_inicio, slot_fim, '[]') with &&
  ) where (status in ('pendente', 'aprovada'))
);

create index if not exists reservas_data_idx on public.reservas (data);
create index if not exists reservas_user_idx on public.reservas (user_id);

-- Registra quem decidiu e quando
create or replace function public.reservas_decisao()
returns trigger
language plpgsql
as $fn$
begin
  if new.status is distinct from old.status then
    new.decidido_em  := now();
    new.decidido_por := lower(coalesce(auth.jwt() ->> 'email', ''));
  end if;
  return new;
end;
$fn$;

drop trigger if exists reservas_decisao on public.reservas;
create trigger reservas_decisao
  before update on public.reservas
  for each row execute function public.reservas_decisao();

-- ---------------------------------------------------------------------
-- 4) Segurança por linha (RLS)
-- ---------------------------------------------------------------------
alter table public.reservas enable row level security;

drop policy if exists "ver as proprias ou todas se admin" on public.reservas;
create policy "ver as proprias ou todas se admin"
  on public.reservas for select to authenticated
  using (public.email_institucional() and (user_id = auth.uid() or public.is_admin()));

drop policy if exists "criar pedido proprio" on public.reservas;
create policy "criar pedido proprio"
  on public.reservas for insert to authenticated
  with check (
    public.email_institucional()
    and user_id = auth.uid()
    and status = 'pendente'
    and solicitante_email = lower(coalesce(auth.jwt() ->> 'email', ''))
    and data >= (now() at time zone 'America/Sao_Paulo')::date
    and extract(isodow from data) between 1 and 5
  );

drop policy if exists "admin decide" on public.reservas;
create policy "admin decide"
  on public.reservas for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------
-- 5) Ocupação para o calendário
--    Devolve só dia, horário e mídia (sem nomes nem detalhes), assim
--    todos os alunos veem o que está ocupado sem ver os dados dos outros.
-- ---------------------------------------------------------------------
create or replace function public.ocupacao(p_inicio date, p_fim date)
returns table (data date, slot_inicio integer, slot_fim integer, espaco integer, status text)
language sql
stable
security definer
set search_path = public
as $fn$
  select r.data, r.slot_inicio, r.slot_fim, r.espaco, r.status
  from public.reservas r
  where public.email_institucional()
    and r.data between p_inicio and p_fim
    and r.status in ('pendente', 'aprovada');
$fn$;

revoke execute on function public.ocupacao(date, date) from public, anon;
grant execute on function public.ocupacao(date, date) to authenticated;

-- ---------------------------------------------------------------------
-- 6) Primeiro administrador (troque pelo seu e-mail e rode)
-- ---------------------------------------------------------------------
-- insert into public.admins (email) values ('seu.nome@nave.org.br');
