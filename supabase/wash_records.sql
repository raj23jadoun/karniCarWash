-- Run once in the Supabase SQL Editor to create the admin wash ledger.
-- Records retain service and amount snapshots, so later catalogue edits do not
-- change historical accounts.

begin;

create table if not exists public.wash_records (
  id uuid primary key default gen_random_uuid(),
  served_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  customer_name text,
  customer_phone text,
  vehicle_type text,
  vehicle_number text,
  service_name text not null,
  amount numeric(10,2) not null check (amount >= 0),
  payment_method text not null default 'cash' check (payment_method in ('cash', 'upi', 'card', 'other')),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  constraint wash_records_customer_name_length check (char_length(customer_name) <= 120),
  constraint wash_records_customer_phone_length check (char_length(customer_phone) <= 30),
  constraint wash_records_vehicle_type_length check (char_length(vehicle_type) <= 80),
  constraint wash_records_vehicle_number_length check (char_length(vehicle_number) <= 20),
  constraint wash_records_service_name_length check (char_length(service_name) between 1 and 120),
  constraint wash_records_notes_length check (char_length(notes) <= 500)
);

create index if not exists wash_records_served_on_idx
  on public.wash_records (served_on desc, created_at desc);

alter table public.wash_records enable row level security;
revoke all on table public.wash_records from anon, authenticated, public;
grant select, insert on table public.wash_records to authenticated;

drop policy if exists skcw_admin_read_wash_records on public.wash_records;
drop policy if exists skcw_admin_read_wash_records_guard on public.wash_records;
drop policy if exists skcw_admin_insert_wash_records on public.wash_records;
drop policy if exists skcw_admin_insert_wash_records_guard on public.wash_records;

create policy skcw_admin_read_wash_records
  on public.wash_records for select to authenticated
  using ((select public.is_admin()));
create policy skcw_admin_read_wash_records_guard
  on public.wash_records as restrictive for select to authenticated
  using ((select public.is_admin()));
create policy skcw_admin_insert_wash_records
  on public.wash_records for insert to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()));
create policy skcw_admin_insert_wash_records_guard
  on public.wash_records as restrictive for insert to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()));

commit;
