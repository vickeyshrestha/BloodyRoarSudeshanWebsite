-- Admin portal: (1) the Delete buttons really delete, (2) a list of IP addresses that are never recorded.
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste all of this -> Run. Safe to run again.
-- Run ve_site_visits.sql first if the Website section has never been set up.
--
-- 1. Without a delete rule Supabase answers "OK" to a delete and removes nothing: cik_visit_logs (Injured Dragons)
--    never had one. These rules only let the admin login delete; nobody else gains anything.
-- 2. The list is checked by the database itself, so it works for the website, both games and every installed
--    version at once: a visit or download from a listed address is dropped without an error.

-- ---------- 1. deleting ----------
do $$
declare t text;
begin
  foreach t in array array['cik_visit_logs', 'br_traffic_logs', 'br_high_scores'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "ve_admin_delete" on public.%I', t);
      execute format('create policy "ve_admin_delete" on public.%I for delete to anon, authenticated using (public.ve_is_admin())', t);
      execute format('grant delete on public.%I to anon, authenticated', t);
    end if;
  end loop;
end $$;

-- ---------- 2. addresses that are not recorded ----------
create table if not exists public.ve_excluded_ips (
  net        cidr primary key,   -- one IPv4 address, or a network (IPv6: the whole /64 of a home)
  note       text check (char_length(note) <= 120),
  created_at timestamptz not null default now()
);
alter table public.ve_excluded_ips enable row level security;
drop policy if exists "ve_excluded_ips_admin_read" on public.ve_excluded_ips;
create policy "ve_excluded_ips_admin_read" on public.ve_excluded_ips for select to anon, authenticated using (public.ve_is_admin());
drop policy if exists "ve_excluded_ips_admin_delete" on public.ve_excluded_ips;
create policy "ve_excluded_ips_admin_delete" on public.ve_excluded_ips for delete to anon, authenticated using (public.ve_is_admin());
revoke all on public.ve_excluded_ips from anon, authenticated;
grant select, delete on public.ve_excluded_ips to anon, authenticated;

-- the address in a column: plain, or at the end of "City, Country · 1.2.3.4"; null when there is none
create or replace function public.ve_ip_of(v text) returns inet
language plpgsql immutable set search_path = public as $$
begin
  return coalesce(substring(v from '·\s*([0-9A-Fa-f.:]+)\s*$'), v)::inet;
exception when others then return null;
end $$;

-- add an address (admin only); returns what was stored. IPv6 devices change the end of their address all the
-- time, so a single IPv6 address is stored as its /64: the home it belongs to.
create or replace function public.ve_exclude_ip(p_ip text, p_note text default null) returns text
language plpgsql security definer set search_path = public as $$
declare a inet; n cidr;
begin
  if not public.ve_is_admin() then raise exception 'Admin login needed'; end if;
  begin a := trim(p_ip)::inet;
  exception when others then raise exception 'That is not an IP address'; end;
  if family(a) = 6 and masklen(a) > 64 then a := set_masklen(a, 64); end if;
  if masklen(a) < (case family(a) when 4 then 16 else 32 end) then raise exception 'That range is too large'; end if;
  n := network(a);
  insert into public.ve_excluded_ips (net, note) values (n, nullif(left(trim(p_note), 120), ''))
    on conflict (net) do update set note = coalesce(excluded.note, ve_excluded_ips.note);
  return n::text;
end $$;

-- delete everything already recorded from an address or network (admin only); returns the number of rows
create or replace function public.ve_delete_ip_rows(p_net text) returns bigint
language plpgsql security definer set search_path = public as $$
declare c record; n cidr := p_net::cidr; k bigint; total bigint := 0;
begin
  if not public.ve_is_admin() then raise exception 'Admin login needed'; end if;
  if masklen(n) < (case family(n) when 4 then 16 else 32 end) then raise exception 'That range is too large'; end if;
  for c in select * from (values ('ve_site_visits', 'ip'), ('cik_visit_logs', 'ip_address'), ('br_traffic_logs', 'location')) x(t, col) loop
    if to_regclass('public.' || c.t) is not null then
      execute format('delete from public.%I where public.ve_ip_of(%I::text) <<= $1', c.t, c.col) using n;
      get diagnostics k = row_count;
      total := total + k;
    end if;
  end loop;
  return total;
end $$;

-- before a row is stored: drop it when its address is on the list. Any problem here lets the row through.
create or replace function public.ve_skip_excluded() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.ve_excluded_ips e where public.ve_ip_of(to_jsonb(new) ->> tg_argv[0]) <<= e.net) then
    return null;
  end if;
  return new;
exception when others then return new;
end $$;
do $$
declare c record;
begin
  for c in select * from (values ('ve_site_visits', 'ip'), ('cik_visit_logs', 'ip_address'), ('br_traffic_logs', 'location')) x(t, col) loop
    if to_regclass('public.' || c.t) is not null then
      execute format('drop trigger if exists ve_skip_excluded on public.%I', c.t);
      execute format('create trigger ve_skip_excluded before insert on public.%I for each row execute function public.ve_skip_excluded(%L)', c.t, c.col);
    end if;
  end loop;
end $$;

grant execute on function public.ve_exclude_ip(text, text) to anon, authenticated;       -- both check the admin login
grant execute on function public.ve_delete_ip_rows(text) to anon, authenticated;
notify pgrst, 'reload schema';
