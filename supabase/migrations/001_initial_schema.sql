create extension if not exists "uuid-ossp";

create table clientes (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  nome        text not null,
  email       text,
  telefone    text,
  empresa     text,
  notas       text,
  criado_em   timestamptz default now() not null
);

alter table clientes enable row level security;

create policy "owner_all" on clientes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table etapas_pipeline (
  id      uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  nome    text not null,
  ordem   integer not null default 0,
  cor     text not null default '#6366f1'
);

alter table etapas_pipeline enable row level security;

create policy "owner_all" on etapas_pipeline
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table negocios (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid references auth.users(id) on delete cascade not null,
  titulo     text not null,
  valor      numeric(12,2),
  cliente_id uuid references clientes(id) on delete set null,
  etapa_id   uuid references etapas_pipeline(id) on delete set null,
  notas      text,
  criado_em  timestamptz default now() not null
);

alter table negocios enable row level security;

create policy "owner_all" on negocios
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
