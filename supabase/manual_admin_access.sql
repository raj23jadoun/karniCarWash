-- Review and run once in the Supabase SQL Editor for the connected project.
-- This does not create or alter tables. It preserves the current schema,
-- keeps public booking INSERT available, and blocks anonymous booking reads.
-- The project README says public.is_admin() is the existing admin predicate.

begin;

do $$
begin
  if to_regprocedure('public.is_admin()') is null then
    raise exception 'Expected public.is_admin() was not found; stop and inspect the existing admin policies first.';
  end if;
end
$$;

alter table public.bookings enable row level security;
alter table public.services enable row level security;
alter table public.profiles enable row level security;

-- Public visitors can submit the fields used by the booking form, but cannot
-- read bookings or set status / submission metadata.
revoke select, insert, update, delete on table public.bookings from anon, authenticated, public;
grant insert (service_id, customer_name, customer_phone, customer_email,
              vehicle_type, vehicle_number, booking_at, notes)
  on table public.bookings to anon;

-- The authenticated role receives table privileges, while the policies below
-- restrict booking reads and updates to administrators.
grant select on table public.bookings to authenticated;
grant update (status) on table public.bookings to authenticated;

-- Public service listings remain available; only administrators can manage them.
revoke insert, update, delete on table public.services from anon, authenticated, public;
grant select on table public.services to anon, authenticated;
grant insert (name, description, price, duration_minutes)
  on table public.services to authenticated;
grant update (is_active) on table public.services to authenticated;

-- The admin page only needs each signed-in user's own role.
revoke all privileges on table public.profiles from anon, authenticated, public;
grant select (id, role) on table public.profiles to authenticated;

drop policy if exists skcw_public_insert_pending_booking on public.bookings;
drop policy if exists skcw_public_insert_pending_booking_guard on public.bookings;
drop policy if exists skcw_admin_read_bookings on public.bookings;
drop policy if exists skcw_admin_read_bookings_guard on public.bookings;
drop policy if exists skcw_admin_update_bookings on public.bookings;
drop policy if exists skcw_admin_update_bookings_guard on public.bookings;

create policy skcw_public_insert_pending_booking
  on public.bookings for insert to anon
  with check (status = 'pending');

-- A restrictive policy also prevents any older permissive anon INSERT policy
-- from allowing a public caller to choose an admin-controlled status.
create policy skcw_public_insert_pending_booking_guard
  on public.bookings as restrictive for insert to anon
  with check (status = 'pending');

create policy skcw_admin_read_bookings
  on public.bookings for select to authenticated
  using ((select public.is_admin()));
create policy skcw_admin_read_bookings_guard
  on public.bookings as restrictive for select to authenticated
  using ((select public.is_admin()));

create policy skcw_admin_update_bookings
  on public.bookings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy skcw_admin_update_bookings_guard
  on public.bookings as restrictive for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists skcw_public_read_active_services on public.services;
drop policy if exists skcw_admin_read_services on public.services;
drop policy if exists skcw_admin_read_services_guard on public.services;
drop policy if exists skcw_admin_add_services on public.services;
drop policy if exists skcw_admin_add_services_guard on public.services;
drop policy if exists skcw_admin_toggle_services on public.services;
drop policy if exists skcw_admin_toggle_services_guard on public.services;

create policy skcw_public_read_active_services
  on public.services for select to anon
  using (is_active is true);
create policy skcw_admin_read_services
  on public.services for select to authenticated
  using ((select public.is_admin()));
create policy skcw_admin_read_services_guard
  on public.services as restrictive for select to authenticated
  using ((select public.is_admin()));

create policy skcw_admin_add_services
  on public.services for insert to authenticated
  with check ((select public.is_admin()));
create policy skcw_admin_add_services_guard
  on public.services as restrictive for insert to authenticated
  with check ((select public.is_admin()));

create policy skcw_admin_toggle_services
  on public.services for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy skcw_admin_toggle_services_guard
  on public.services as restrictive for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists skcw_user_read_own_profile on public.profiles;
drop policy if exists skcw_user_read_own_profile_guard on public.profiles;

create policy skcw_user_read_own_profile
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy skcw_user_read_own_profile_guard
  on public.profiles as restrictive for select to authenticated
  using (id = (select auth.uid()));

commit;
