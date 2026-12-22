-- Vickey Entertainment website: visit tracking (page views, time on page, clicks), read in the admin portal's
-- "Website" category. Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste all of this -> Run.
-- Safe to run again.
--
-- Rows are written by the website's /hit function with the publishable key (like br_traffic_logs).
-- Only the admin login can read or delete them: the admin portal sends x-admin-user / x-admin-pass headers,
-- checked with the existing admin_verify_login function.

create table if not exists public.ve_site_visits (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  event        text not null check (event in ('view', 'leave', 'click')),
  visitor_id   text check (char_length(visitor_id) <= 40),   -- same browser across visits (kept in the browser)
  session_id   text check (char_length(session_id) <= 40),   -- one visit; a new one after 30 minutes away
  view_id      text check (char_length(view_id) <= 40),      -- one page view (ties its 'leave' and clicks to it)
  step         int,                                          -- page number within the visit
  path         text check (char_length(path) <= 300),
  hash         text check (char_length(hash) <= 100),
  referrer     text check (char_length(referrer) <= 500),
  label        text check (char_length(label) <= 120),       -- clicks: the button or link text
  href         text check (char_length(href) <= 500),        -- clicks: where it goes
  seconds      int,                                          -- 'leave': time spent on the page
  ip           text check (char_length(ip) <= 64),
  city         text check (char_length(city) <= 100),
  region       text check (char_length(region) <= 100),
  postal_code  text check (char_length(postal_code) <= 20),
  country      text check (char_length(country) <= 100),
  country_code text check (char_length(country_code) <= 4),
  continent    text check (char_length(continent) <= 4),
  latitude     double precision,
  longitude    double precision,
  timezone     text check (char_length(timezone) <= 64),
  isp          text check (char_length(isp) <= 200),
  asn          int,
  colo         text check (char_length(colo) <= 8),          -- Cloudflare data centre that served the visit
  device       text check (char_length(device) <= 20),
  os           text check (char_length(os) <= 40),
  browser      text check (char_length(browser) <= 40),
  screen       text check (char_length(screen) <= 20),
  language     text check (char_length(language) <= 40),
  user_agent   text check (char_length(user_agent) <= 400)
);
create index if not exists ve_site_visits_created on public.ve_site_visits (created_at desc);
create index if not exists ve_site_visits_visitor on public.ve_site_visits (visitor_id, created_at);
create index if not exists ve_site_visits_event on public.ve_site_visits (event, created_at desc);

-- true when the request carries the admin login (same check the admin portal already uses to log in)
create or replace function public.ve_is_admin() returns boolean
language plpgsql stable security definer set search_path = public as $$
declare h json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
begin
  if (h ->> 'x-admin-user') is null or (h ->> 'x-admin-pass') is null then return false; end if;
  return coalesce(public.admin_verify_login(p_username => h ->> 'x-admin-user', p_password => h ->> 'x-admin-pass'), false);
end $$;
grant execute on function public.ve_is_admin() to anon, authenticated;

alter table public.ve_site_visits enable row level security;
drop policy if exists "ve_site_visits_insert" on public.ve_site_visits;
create policy "ve_site_visits_insert" on public.ve_site_visits for insert to anon, authenticated with check (true);
drop policy if exists "ve_site_visits_admin_read" on public.ve_site_visits;
create policy "ve_site_visits_admin_read" on public.ve_site_visits for select to anon, authenticated using (public.ve_is_admin());
drop policy if exists "ve_site_visits_admin_delete" on public.ve_site_visits;
create policy "ve_site_visits_admin_delete" on public.ve_site_visits for delete to anon, authenticated using (public.ve_is_admin());
grant insert, select, delete on public.ve_site_visits to anon, authenticated;
