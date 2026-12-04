"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addService, addWashRecord, adminSignOut, getWashRecords, setServiceActive, updateBookingStatus, updateBusinessSettings } from "@/app/admin/actions";
import type { BusinessSettings } from "@/lib/business";

export type AdminBooking = {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  booking_at: string;
  created_at: string | null;
  status: string;
  vehicle_type: string | null;
  vehicle_number: string | null;
  service_id: string | null;
  service: { name: string } | null;
};

export type AdminService = { id: string; name: string; description: string | null; price: number; duration_minutes: number | null; is_active: boolean };
export type AdminWashRecord = { id: string; served_on: string; customer_name: string | null; customer_phone: string | null; vehicle_type: string | null; vehicle_number: string | null; service_name: string; amount: number; payment_method: string; notes: string | null; created_at: string | null };
type Summary = { total: number; pending: number; confirmed: number; completed: number };

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled"
};
const statusOptions = ["pending", "confirmed", "in_progress", "completed", "cancelled"];

type DateLabelFormat = "date" | "time" | "dateTime";
const indiaOffsetMilliseconds = 5.5 * 60 * 60 * 1000;
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dateLabel(value: string | null | undefined, format: DateLabelFormat): string {
  if (!value) return "—";

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "—";

  // India uses UTC+05:30 year-round. Shift the instant, then read UTC fields
  // so the display does not depend on the browser's locale or timezone APIs.
  const indiaDate = new Date(timestamp + indiaOffsetMilliseconds);
  const day = indiaDate.getUTCDate();
  const month = monthNames[indiaDate.getUTCMonth()];
  const year = indiaDate.getUTCFullYear();
  const dateText = `${day} ${month} ${year}`;

  if (format === "date") return dateText;

  const hour24 = indiaDate.getUTCHours();
  const hour12 = hour24 % 12 || 12;
  const minutes = String(indiaDate.getUTCMinutes()).padStart(2, "0");
  const timeText = `${hour12}:${minutes} ${hour24 >= 12 ? "pm" : "am"}`;

  return format === "time" ? timeText : `${dateText}, ${timeText}`;
}

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function AdminDashboard({ bookings, services, summary, adminEmail, businessSettings, businessSettingsUnavailable, washRecords, washRecordsUnavailable }: { bookings: AdminBooking[]; services: AdminService[]; summary: Summary; adminEmail: string; businessSettings: BusinessSettings; businessSettingsUnavailable: boolean; washRecords: AdminWashRecord[]; washRecordsUnavailable: boolean }) {
  const router = useRouter();
  const indiaDateParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const datePart = (type: string) => indiaDateParts.find(part => part.type === type)?.value ?? "00";
  const todayIndia = `${datePart("year")}-${datePart("month")}-${datePart("day")}`;
  const [tab, setTab] = useState<"bookings" | "wash" | "services" | "business">("wash");
  const [records, setRecords] = useState(washRecords);
  const [dateFrom, setDateFrom] = useState(`${todayIndia.slice(0, 7)}-01`);
  const [dateTo, setDateTo] = useState(todayIndia);
  const [businessForm, setBusinessForm] = useState(businessSettings);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("en-IN");
    return bookings.filter(booking => {
      const matchesStatus = statusFilter === "all" || booking.status === statusFilter;
      const haystack = [booking.customer_name, booking.customer_phone, booking.vehicle_type, booking.vehicle_number, booking.service?.name]
        .filter(Boolean).join(" ").toLocaleLowerCase("en-IN");
      return matchesStatus && (!term || haystack.includes(term));
    });
  }, [bookings, search, statusFilter]);

  async function changeBookingStatus(id: string, status: string) {
    setBusyId(id);
    setMessage("");
    const result = await updateBookingStatus(id, status);
    setMessage(result.message);
    setBusyId(null);
    if (result.ok) router.refresh();
  }

  async function submitService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const form = event.currentTarget;
    const result = await addService(new FormData(form));
    setMessage(result.message);
    if (result.ok) {
      form.reset();
      router.refresh();
    }
  }

  async function submitWash(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    const form = event.currentTarget;
    const result = await addWashRecord(new FormData(form));
    setMessage(result.message);
    if (result.ok) { form.reset(); await loadWashRange(); router.refresh(); }
  }

  async function loadWashRange(from = dateFrom, to = dateTo) {
    if (from > to) { setMessage("The start date must be before the end date."); return; }
    setMessage("");
    const result = await getWashRecords(from, to);
    if (result.ok) setRecords(result.records as AdminWashRecord[]);
    else setMessage(result.message);
  }

  function setQuickRange(kind: "week" | "month") {
    const end = new Date(`${todayIndia}T00:00:00Z`);
    const start = new Date(end);
    if (kind === "week") start.setUTCDate(end.getUTCDate() - ((end.getUTCDay() + 6) % 7));
    else start.setUTCDate(1);
    const from = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}-${String(start.getUTCDate()).padStart(2, "0")}`;
    setDateFrom(from); setDateTo(todayIndia); void loadWashRange(from, todayIndia);
  }

  async function submitBusinessSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const result = await updateBusinessSettings(businessForm);
    setMessage(result.message);
    if (result.ok) router.refresh();
  }

  function toggleService(service: AdminService) {
    setBusyId(service.id);
    setMessage("");
    startTransition(async () => {
      const result = await setServiceActive(service.id, !service.is_active);
      setMessage(result.message);
      setBusyId(null);
      if (result.ok) router.refresh();
    });
  }

  const statCards = [
    { label: "Total bookings", value: summary.total, tone: "blue" },
    { label: "Pending", value: summary.pending, tone: "amber" },
    { label: "Confirmed", value: summary.confirmed, tone: "cyan" },
    { label: "Completed", value: summary.completed, tone: "green" }
  ];

  return <main className="admin-wrap admin-dashboard container">
    <header className="admin-topbar">
      <a className="brand" href="/" aria-label="Shri Karni Car Wash home"><span className="brand-monogram">SK</span><span className="brand-name">SHRI KARNI<small>CAR WASH · JAIPUR</small></span></a>
      <div className="admin-account"><span className="admin-account-label">SIGNED IN AS</span><strong>{adminEmail}</strong><form action={adminSignOut}><button className="btn btn-light" type="submit">Sign out</button></form></div>
    </header>

    <section className="admin-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> OPERATIONS OVERVIEW</div><h1>Wash ledger<span>.</span></h1><p>Record every car serviced and review your daily accounts.</p></div>
      <a className="admin-site-link" href="/#booking">Open booking page <ArrowIcon /></a>
    </section>

    <section className="admin-stats" aria-label="Booking summaries">{statCards.map(stat => <article className={`admin-stat admin-stat-${stat.tone}`} key={stat.label}><span>{stat.label}</span><strong>{stat.value.toLocaleString("en-IN")}</strong><i aria-hidden="true" /></article>)}</section>

    <div className="admin-tabs" role="tablist" aria-label="Dashboard sections">
      <button type="button" role="tab" aria-selected={tab === "bookings"} className={tab === "bookings" ? "is-active" : ""} onClick={() => setTab("bookings")}>Bookings <span>{summary.total}</span></button>
      <button type="button" role="tab" aria-selected={tab === "wash"} className={tab === "wash" ? "is-active" : ""} onClick={() => setTab("wash")}>Wash accounts</button>
      <button type="button" role="tab" aria-selected={tab === "services"} className={tab === "services" ? "is-active" : ""} onClick={() => setTab("services")}>Services <span>{services.length}</span></button>
      <button type="button" role="tab" aria-selected={tab === "business"} className={tab === "business" ? "is-active" : ""} onClick={() => setTab("business")}>Business settings</button>
    </div>

    {message && <p className="admin-feedback" role="status" aria-live="polite">{message}</p>}

    {tab === "wash" ? <section className="admin-panel" aria-label="Wash accounts">
      <div className="admin-panel-heading"><div><span className="admin-kicker">DAILY SERVICE REGISTER</span><h2>Record a car wash</h2><p>Add one entry each time a vehicle is serviced.</p></div></div>
      {washRecordsUnavailable && <p className="admin-settings-notice">Wash ledger table is not set up yet. Run <code>supabase/wash_records.sql</code> in Supabase SQL Editor, then refresh.</p>}
      <form onSubmit={submitWash} className="admin-service-form wash-entry-form">
        <label className="field">Service date<input name="served_on" type="date" required defaultValue={todayIndia} /></label>
        <label className="field">Service / wash<input name="service_name" list="wash-service-list" required maxLength={120} placeholder="e.g. Full wash" /></label>
        <datalist id="wash-service-list">{services.map(service => <option key={service.id} value={service.name} />)}</datalist>
        <label className="field">Amount received (₹)<input name="amount" type="number" min="0" max="1000000" step="0.01" required placeholder="0" /></label>
        <label className="field">Payment method<select name="payment_method" defaultValue="cash"><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="other">Other</option></select></label>
        <label className="field">Customer name (optional)<input name="customer_name" maxLength={120} placeholder="Customer name" /></label>
        <label className="field">Phone (optional)<input name="customer_phone" inputMode="tel" maxLength={30} placeholder="Phone number" /></label>
        <label className="field">Vehicle type<input name="vehicle_type" maxLength={80} placeholder="e.g. Hatchback" /></label>
        <label className="field">Vehicle number<input name="vehicle_number" maxLength={20} placeholder="e.g. RJ14 AB 1234" /></label>
        <label className="field wash-notes">Notes (optional)<input name="notes" maxLength={500} placeholder="Anything to remember" /></label>
        <button className="btn btn-primary" type="submit">Save wash entry <ArrowIcon /></button>
      </form>
      <div className="admin-panel-heading wash-report-heading"><div><span className="admin-kicker">WASH REPORT</span><h2>Cars and collection</h2><p>Choose a week, month, or any date range.</p></div></div>
      <div className="wash-range-controls"><button className="btn btn-light" type="button" onClick={() => setQuickRange("week")}>This week</button><button className="btn btn-light" type="button" onClick={() => setQuickRange("month")}>This month</button><label>From<input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} /></label><label>To<input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} /></label><button className="btn btn-primary" type="button" onClick={() => void loadWashRange()}>Show report</button></div>
      <div className="admin-stats wash-report-stats"><article className="admin-stat admin-stat-blue"><span>Cars washed</span><strong>{records.length.toLocaleString("en-IN")}</strong></article><article className="admin-stat admin-stat-green"><span>Amount recorded</span><strong>₹{records.reduce((sum, record) => sum + Number(record.amount || 0), 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></article></div>
      {records.length === 0 ? <div className="admin-empty"><h3>No wash entries in this range.</h3><p>Saved entries will appear here.</p></div> : <div className="admin-table-wrap"><table className="admin-service-table wash-record-table"><thead><tr><th>Date</th><th>Service</th><th>Vehicle</th><th>Customer</th><th>Payment</th><th>Amount</th></tr></thead><tbody>{records.map(record => <tr key={record.id}><td>{dateLabel(record.served_on, "date")}</td><td>{record.service_name}</td><td>{[record.vehicle_type, record.vehicle_number].filter(Boolean).join(" · ") || "—"}</td><td>{record.customer_name || "Walk-in"}{record.customer_phone && <small className="wash-phone">{record.customer_phone}</small>}</td><td>{record.payment_method.toUpperCase()}</td><td>₹{Number(record.amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td></tr>)}</tbody></table></div>}
    </section> : tab === "bookings" ? <section className="admin-panel" aria-label="Bookings">
      <div className="admin-panel-heading"><div><span className="admin-kicker">CUSTOMER REQUESTS</span><h2>Recent bookings</h2><p>Latest 250 requests, newest submissions first.</p></div><span className="admin-panel-count">{filteredBookings.length} shown</span></div>
      <div className="admin-filters">
        <label className="admin-search">Search<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Name, phone, vehicle, service…" /></label>
        <label className="admin-status-filter">Status<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{statusOptions.map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
      </div>
      {filteredBookings.length === 0 ? <div className="admin-empty"><span>01 / NOTHING TO SHOW</span><h3>{bookings.length ? "No matching bookings." : "No bookings yet."}</h3><p>{bookings.length ? "Try another name, phone number or status." : "New customer requests will appear here."}</p></div> : <div className="admin-table-wrap"><table className="admin-booking-table"><thead><tr><th>Customer</th><th>Service</th><th>Vehicle</th><th>Booking date &amp; time</th><th>Submitted</th><th>Status</th><th>Update status</th></tr></thead><tbody>{filteredBookings.map(booking => <tr key={booking.id}>
        <td><div className="booking-customer"><strong>{booking.customer_name}</strong><a href={`tel:${booking.customer_phone}`}>{booking.customer_phone}</a></div></td>
        <td>{booking.service?.name || "To be discussed"}</td>
        <td>{[booking.vehicle_type, booking.vehicle_number].filter(Boolean).join(" · ") || "—"}</td>
        <td><div className="booking-datetime"><strong>{dateLabel(booking.booking_at, "date")}</strong><span>{dateLabel(booking.booking_at, "time")}</span></div></td>
        <td>{dateLabel(booking.created_at, "dateTime")}</td>
        <td><span className={`booking-status status-${booking.status}`}>{statusLabels[booking.status] || booking.status}</span></td>
        <td><select className="booking-status-select" aria-label={`Update status for ${booking.customer_name}`} value={booking.status} disabled={busyId === booking.id || isPending} onChange={event => void changeBookingStatus(booking.id, event.target.value)}>{[...new Set([...statusOptions, booking.status])].map(status => <option key={status} value={status}>{statusLabels[status] || status}</option>)}</select></td>
      </tr>)}</tbody></table></div>}
      {bookings.length === 250 && <p className="admin-list-note">Only the newest 250 bookings are loaded. Older booking records remain in Supabase.</p>}
    </section> : tab === "services" ? <section className="admin-panel" aria-label="Service management">
      <div className="admin-panel-heading"><div><span className="admin-kicker">SERVICE CATALOGUE</span><h2>Manage services</h2><p>Add real service names and prices shown on the public website.</p></div><span className="admin-panel-count">{services.length} services</span></div>
      <form onSubmit={submitService} className="admin-service-form">
        <label className="field">Service name<input name="name" required minLength={2} maxLength={120} placeholder="e.g. Foam wash" /></label>
        <label className="field">Price (INR)<input name="price" required min="0" type="number" step="0.01" placeholder="0" /></label>
        <label className="field">Duration in minutes<input name="duration_minutes" min="1" type="number" placeholder="Optional" /></label>
        <label className="field admin-service-description">Description<input name="description" maxLength={1000} placeholder="Short service description" /></label>
        <button className="btn btn-primary" type="submit">Add service <ArrowIcon /></button>
      </form>
      <div className="admin-table-wrap"><table className="admin-service-table"><thead><tr><th>Service</th><th>Price</th><th>Duration</th><th>Visibility</th><th>Action</th></tr></thead><tbody>{services.map(service => <tr key={service.id}><td><div className="booking-customer"><strong>{service.name}</strong><span>{service.description || "—"}</span></div></td><td>₹{Number(service.price).toLocaleString("en-IN")}</td><td>{service.duration_minutes ? `${service.duration_minutes} min` : "—"}</td><td><span className={`service-visibility ${service.is_active ? "active" : "hidden"}`}>{service.is_active ? "Visible" : "Hidden"}</span></td><td><button className="btn btn-light service-toggle" type="button" disabled={busyId === service.id || isPending} onClick={() => toggleService(service)}>{service.is_active ? "Hide" : "Show"}</button></td></tr>)}</tbody></table>{services.length === 0 && <div className="admin-empty"><h3>No services yet.</h3><p>Add a service with its confirmed price to show it on the website.</p></div>}</div>
    </section> : <section className="admin-panel" aria-label="Business settings">
      <div className="admin-panel-heading"><div><span className="admin-kicker">PUBLIC CONTACT DETAILS</span><h2>Business settings</h2><p>These details appear on the website, WhatsApp links and map.</p></div></div>
      {businessSettingsUnavailable && <p className="admin-settings-notice">Settings table is not available yet. Run <code>supabase/business_settings.sql</code> in Supabase SQL Editor, then refresh.</p>}
      <form onSubmit={submitBusinessSettings} className="admin-service-form admin-business-form">
        <label className="field">Business name<input required maxLength={120} value={businessForm.name} onChange={e => setBusinessForm({ ...businessForm, name: e.target.value })} /></label>
        <label className="field">Hindi name<input lang="hi" maxLength={120} value={businessForm.hindiName} onChange={e => setBusinessForm({ ...businessForm, hindiName: e.target.value })} /></label>
        <label className="field">Phone for display<input required maxLength={30} value={businessForm.phoneDisplay} onChange={e => setBusinessForm({ ...businessForm, phoneDisplay: e.target.value })} /></label>
        <label className="field">WhatsApp number (country code + digits)<input required inputMode="numeric" maxLength={18} value={businessForm.phoneDigits} onChange={e => setBusinessForm({ ...businessForm, phoneDigits: e.target.value })} placeholder="9198XXXXXXXX" /></label>
        <label className="field admin-settings-wide">Business address<textarea required maxLength={500} rows={3} value={businessForm.address} onChange={e => setBusinessForm({ ...businessForm, address: e.target.value })} /></label>
        <label className="field admin-settings-wide">Google Maps search or place query<input required maxLength={300} value={businessForm.mapsQuery} onChange={e => setBusinessForm({ ...businessForm, mapsQuery: e.target.value })} /></label>
        <button className="btn btn-primary" type="submit">Save business settings <ArrowIcon /></button>
      </form>
    </section>}

    <footer className="admin-footer"><a href="/">← Shri Karni Car Wash website</a><span>Dashboard access is controlled by Supabase Auth and database policies.</span></footer>
  </main>;
}
