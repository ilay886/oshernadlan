-- אושר נדל"ן: הקמת מאגר הנתונים. הדביקו את כל הקובץ ב-Supabase > SQL Editor ולחצו Run.
-- שנו את המייל בשורה המסומנת למייל של בעל האתר.

create table if not exists public.admins (email text primary key);
insert into public.admins (email) values ('OWNER@EXAMPLE.COM')   -- <<< המייל של בעל האתר
  on conflict do nothing;
alter table public.admins enable row level security;            -- אף אחד לא קורא/כותב מהאתר

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  cat text default 'דירה', deal text default 'מכירה',
  title text not null check (char_length(title) <= 200),
  city text check (char_length(city) <= 100), address text check (char_length(address) <= 200),
  price numeric, rooms text, size text, floor text,
  descr text check (char_length(descr) <= 5000),
  photos jsonb not null default '[]', status text not null default 'active'
);
alter table public.listings enable row level security;
drop policy if exists "read listings" on public.listings;
drop policy if exists "owner writes listings" on public.listings;
create policy "read listings" on public.listings for select using (true);
create policy "owner writes listings" on public.listings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.site (id int primary key default 1 check (id = 1), data jsonb not null default '{}');
insert into public.site (id) values (1) on conflict do nothing;
alter table public.site enable row level security;
drop policy if exists "read site" on public.site;
drop policy if exists "owner writes site" on public.site;
create policy "read site" on public.site for select using (true);
create policy "owner writes site" on public.site for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- תמונות וסרטונים: ציבוריים לצפייה, רק בעל האתר מעלה ומוחק. עד 50MB לקובץ.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','video/webm'])
on conflict (id) do update set public = true, file_size_limit = 52428800, allowed_mime_types = array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','video/webm'];
drop policy if exists "owner uploads photos" on storage.objects;
drop policy if exists "owner deletes photos" on storage.objects;
drop policy if exists "owner reads photos" on storage.objects;
create policy "owner uploads photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());
create policy "owner deletes photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_admin());
create policy "owner reads photos" on storage.objects for select to authenticated using (bucket_id = 'photos' and public.is_admin());

-- פרסום אוטומטי ברשתות: טקסט הפוסט, קישור, והאם לפרסם
alter table public.listings add column if not exists caption text;
alter table public.listings add column if not exists link text;
alter table public.listings add column if not exists share boolean not null default false;
alter table public.listings add column if not exists feats jsonb not null default '[]';
