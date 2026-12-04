import { AdminLoginForm } from "@/components/AdminLoginForm";
import { AdminDashboard, type AdminBooking, type AdminService, type AdminWashRecord } from "@/app/admin/AdminDashboard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adminSignOut } from "@/app/admin/actions";
import { defaultBusiness, type BusinessSettings } from "@/lib/business";

export const dynamic = "force-dynamic";

type CountResult = { count: number | null; error: { message: string } | null };

async function getBookingCount(status?: string): Promise<CountResult> {
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("bookings").select("id", { count: "exact", head: true });
  if (status) query = query.eq("status", status);
  const { count, error } = await query;
  return { count, error };
}

export default async function AdminPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return <main className="admin-wrap container"><div className="admin-config-message"><h1>Admin dashboard setup</h1><p>Configure the Supabase URL and publishable key, then restart the app.</p></div></main>;

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return <AdminLoginForm />;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return <main className="admin-wrap admin-login-wrap container">
      <a className="brand" href="/" aria-label="Shri Karni Car Wash home"><span className="brand-monogram">SK</span><span className="brand-name">SHRI KARNI<small>CAR WASH · JAIPUR</small></span></a>
      <section className="admin-login-card admin-denied"><div className="eyebrow"><span className="eyebrow-line" /> ACCESS RESTRICTED</div><h1>Admin access required.</h1><p className="muted">This Supabase account is not assigned the admin role. Booking records have not been loaded.</p><form action={adminSignOut}><button className="btn btn-light" type="submit">Sign out</button></form></section>
    </main>;
  }

  const todayParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const datePart = (type: string) => todayParts.find(part => part.type === type)?.value ?? "00";
  const today = `${datePart("year")}-${datePart("month")}-${datePart("day")}`;
  const monthStart = `${today.slice(0, 7)}-01`;
  const [bookingResult, serviceResult, totalResult, pendingResult, confirmedResult, completedResult, businessResult, washResult] = await Promise.all([
    supabase.from("bookings").select("id,customer_name,customer_phone,customer_email,booking_at,created_at,status,vehicle_type,vehicle_number,service_id,service:services(name)").order("created_at", { ascending: false }).limit(250),
    supabase.from("services").select("id,name,description,price,duration_minutes,is_active").order("display_order"),
    getBookingCount(),
    getBookingCount("pending"),
    getBookingCount("confirmed"),
    getBookingCount("completed"),
    supabase.from("business_settings").select("name,hindi_name,phone_display,phone_digits,address,maps_query").eq("id", true).maybeSingle(),
    supabase.from("wash_records").select("id,served_on,customer_name,customer_phone,vehicle_type,vehicle_number,service_name,amount,payment_method,notes,created_at").gte("served_on", monthStart).lte("served_on", today).order("served_on", { ascending: false }).order("created_at", { ascending: false })
  ]);

  const loadError = bookingResult.error?.message || serviceResult.error?.message || totalResult.error?.message || pendingResult.error?.message || confirmedResult.error?.message || completedResult.error?.message;
  if (loadError) return <main className="admin-wrap container"><div className="admin-config-message"><h1>Dashboard data could not load.</h1><p>{loadError}</p><p>Confirm that your RLS policies permit this admin account to read bookings and services.</p></div></main>;

  return <AdminDashboard
    adminEmail={user.email ?? "Admin"}
    bookings={(bookingResult.data ?? []) as unknown as AdminBooking[]}
    services={(serviceResult.data ?? []) as AdminService[]}
    businessSettings={businessResult.data ? {
      name: businessResult.data.name,
      hindiName: businessResult.data.hindi_name,
      phoneDisplay: businessResult.data.phone_display,
      phoneDigits: businessResult.data.phone_digits,
      address: businessResult.data.address,
      mapsQuery: businessResult.data.maps_query
    } : defaultBusiness as BusinessSettings}
    businessSettingsUnavailable={Boolean(businessResult.error || !businessResult.data)}
    summary={{
      total: totalResult.count ?? 0,
      pending: pendingResult.count ?? 0,
      confirmed: confirmedResult.count ?? 0,
      completed: completedResult.count ?? 0
    }}
    washRecords={(washResult.data ?? []) as AdminWashRecord[]}
    washRecordsUnavailable={Boolean(washResult.error)}
  />;
}
