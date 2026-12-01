-- Run in Supabase SQL Editor to enable the admin-editable public details.
-- The single row contains public contact/location data; only admins may change it.

begin;

create table if not exists public.business_settings (
  id boolean primary key default true check (id is true),
  name text not null,
  hindi_name text not null default '',
  phone_display text not null,
  phone_digits text not null check (phone_digits ~ '^[0-9]{8,15}$'),
  address text not null,
  maps_query text not null,
  updated_at timestamptz not null default now()
);

alter table public.business_settings enable row level security;

revoke all privileges on table public.business_settings from anon, authenticated, public;
grant select on table public.business_settings to anon, authenticated;
grant update (name, hindi_name, phone_display, phone_digits, address, maps_query, updated_at)
  on table public.business_settings to authenticated;

insert into public.business_settings (id, name, hindi_name, phone_display, phone_digits, address, maps_query)
values (
  true,
  'Shri Karni Car Wash',
  'श्री करणी कार वॉश',
  '089809 58445',
  '918980958445',
  '206 Bigha, Plot No. 655, Kalwar Road, Opposite Krishna Enclave, Gokul Nagar, Jhotwara, Jaipur, Rajasthan 302012',
  'Shri Karni Car Wash, WPWF+FV Jaipur, Rajasthan'
)
on conflict (id) do nothing;

-- Correct the previously seeded UTF-8-as-text value without overwriting a
-- Hindi name an administrator may already have edited.
update public.business_settings
set hindi_name = 'श्री करणी कार वॉश'
where id is true
  and (hindi_name like 'à¤%' or hindi_name like 'Ã%');

drop policy if exists skcw_public_read_business_settings on public.business_settings;
drop policy if exists skcw_admin_read_business_settings on public.business_settings;
drop policy if exists skcw_admin_update_business_settings on public.business_settings;
drop policy if exists skcw_admin_update_business_settings_guard on public.business_settings;

create policy skcw_public_read_business_settings
  on public.business_settings for select to anon
  using (true);
create policy skcw_admin_read_business_settings
  on public.business_settings for select to authenticated
  using (true);
create policy skcw_admin_update_business_settings
  on public.business_settings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy skcw_admin_update_business_settings_guard
  on public.business_settings as restrictive for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

commit;
