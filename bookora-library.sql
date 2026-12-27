-- Optional: in einem eigenen Supabase-Projekt über SQL Editor ausführen.
-- Nur das serverseitige Service-Role-Secret erhält Zugriff; nie im Browser verwenden.
create table if not exists public.bookora_books (
  id text primary key check (id ~ '^own-[a-zA-Z0-9-]+$'),
  title text not null,
  book_author text not null,
  owner text not null,
  project jsonb not null,
  revision integer not null check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.bookora_books enable row level security;
revoke all on table public.bookora_books from anon, authenticated;
grant select, insert, update, delete on table public.bookora_books to service_role;
