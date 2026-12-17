-- Выполнить один раз: Supabase → SQL Editor → New query → Run.
create table public.records (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('product', 'client', 'order', 'settings')),
  id         text not null,
  data       jsonb,
  updated_at timestamptz not null,
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index records_pull on public.records (user_id, synced_at);

-- synced_at ставит сервер: по нему устройства забирают чужие изменения (не зависит от часов на устройствах).
create function public.touch_synced() returns trigger language plpgsql as $$
begin new.synced_at := now(); return new; end $$;
create trigger records_touch before insert or update on public.records
  for each row execute function public.touch_synced();

-- Каждый видит и меняет только свои строки.
alter table public.records enable row level security;
create policy "own rows" on public.records for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Доступ к таблице через API только для вошедших пользователей (RLS выше ограничивает строки).
grant select, insert, update, delete on public.records to authenticated;
