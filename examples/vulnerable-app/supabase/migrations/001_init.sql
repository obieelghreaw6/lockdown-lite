create table public.profiles (
  id uuid primary key references auth.users,
  email text,
  is_admin boolean default false
);

create table public.notes (
  id bigint generated always as identity primary key,
  user_id uuid,
  body text
);

create table public.payments (
  id uuid primary key,
  user_id uuid,
  paid boolean default false
);

create table public.posts (id bigint primary key, body text);
alter table public.posts enable row level security;
create policy "anyone can write" on public.posts for all using (true) with check (true);
create policy "anyone can read" on public.posts for select using (true);
