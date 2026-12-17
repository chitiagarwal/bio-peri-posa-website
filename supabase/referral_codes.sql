-- Apply once in the existing Bio Periposa Supabase project.
-- The administrator UUID is the same allowlisted account used by quality_reports_security.sql.
begin;
create table public.referral_codes (
  code text primary key check (code ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'),
  partner_name text not null check (char_length(btrim(partner_name)) between 1 and 120),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from public, anon, authenticated;
grant select, insert, update on public.referral_codes to authenticated;
create policy referral_admin_select on public.referral_codes for select to authenticated using ((select auth.uid()) = '511e60d1-1282-483b-b634-e3172f2cef5e'::uuid);
create policy referral_admin_insert on public.referral_codes for insert to authenticated with check ((select auth.uid()) = '511e60d1-1282-483b-b634-e3172f2cef5e'::uuid);
create policy referral_admin_update on public.referral_codes for update to authenticated using ((select auth.uid()) = '511e60d1-1282-483b-b634-e3172f2cef5e'::uuid) with check ((select auth.uid()) = '511e60d1-1282-483b-b634-e3172f2cef5e'::uuid);
-- Only return whether one exact submitted code is active; never expose the list or partner identities.
create schema referral_private;
revoke all on schema referral_private from public;
grant usage on schema referral_private to anon, authenticated;
create function referral_private.is_active(submitted_code text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.referral_codes
    where code = upper(btrim(submitted_code)) and active = true
      and char_length(submitted_code) <= 64
  );
$$;
revoke all on function referral_private.is_active(text) from public, anon, authenticated;
grant execute on function referral_private.is_active(text) to anon, authenticated;
-- The exposed RPC is not privileged. The private helper returns only an eligibility boolean.
create function public.validate_referral_code(submitted_code text)
returns boolean language sql stable security invoker set search_path = ''
as $$ select referral_private.is_active(submitted_code); $$;
revoke all on function public.validate_referral_code(text) from public, anon, authenticated;
grant execute on function public.validate_referral_code(text) to anon, authenticated;
commit;
