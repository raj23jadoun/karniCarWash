"use client";

import { FormEvent, useEffect, useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type Service = { id: string; name: string; price: number };
type FormState = { service_id: string; customer_name: string; customer_phone: string; customer_email: string; vehicle_type: string; vehicle_number: string; booking_at: string; notes: string };
const emptyForm: FormState = { service_id: "", customer_name: "", customer_phone: "", customer_email: "", vehicle_type: "", vehicle_number: "", booking_at: "", notes: "" };

export function BookingForm() {
  const [services, setServices] = useState<Service[]>([]);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    async function load() {
      if (!supabase) return;
      const { data } = await supabase.from("services").select("id,name,price").eq("is_active", true).order("display_order");
      if (data) setServices(data as Service[]);
    }
    void load();
  }, []);

  function update(key: keyof FormState, value: string) {
    setForm(old => ({ ...old, [key]: value }));
    setMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);
    if (!supabaseConfigured || !supabase) { setMessage("Booking is unavailable right now. Please contact us on WhatsApp."); return; }
    setBusy(true);
    const bookingAt = new Date(form.booking_at);
    if (Number.isNaN(bookingAt.getTime()) || bookingAt <= new Date()) { setMessage("Please choose a future date and time."); setBusy(false); return; }
    const payload = {
      service_id: form.service_id || null,
      customer_name: form.customer_name.trim(),
      customer_phone: form.customer_phone.trim(),
      customer_email: form.customer_email.trim() || null,
      vehicle_type: form.vehicle_type.trim() || null,
      vehicle_number: form.vehicle_number.trim() || null,
      booking_at: bookingAt.toISOString(),
      notes: form.notes.trim() || null,
      website: ""
    };
    let response: Response;
    try {
      response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch {
      setBusy(false);
      setMessage("We could not reach the booking service. Please contact us on WhatsApp.");
      return;
    }

    const result = await response.json().catch(() => null) as { ok?: boolean; error?: string; notificationSent?: boolean } | null;
    setBusy(false);
    if (!response.ok || !result?.ok) { setMessage(`We could not send your request. ${result?.error || "Please try again."}`); return; }
    setSuccess(true);
    setMessage(result.notificationSent
      ? "Your request is on its way. Our team has also been notified on WhatsApp. We will contact you to confirm your visit."
      : "Your request is saved. Our team notification could not be delivered automatically, but we will contact you to confirm your visit.");
    setForm(emptyForm);
  }

  return <form className="booking-form" onSubmit={submit}>
    <label className="booking-honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" value="" readOnly /></label>
    {!supabaseConfigured && <div className="booking-message error" role="status">Booking is unavailable until Supabase is configured. Please contact us on WhatsApp.</div>}
    <div className="form-grid">
      <label className="field">Your name<input required minLength={2} maxLength={100} autoComplete="name" value={form.customer_name} onChange={e => update("customer_name", e.target.value)} placeholder="e.g. Aditi Sharma" /></label>
      <label className="field">Mobile number<input required type="tel" inputMode="tel" autoComplete="tel" pattern="[+0-9() -]{8,18}" title="Enter a valid phone number" value={form.customer_phone} onChange={e => update("customer_phone", e.target.value)} placeholder="Your best contact number" /></label>
      <label className="field">Vehicle type &amp; model<input value={form.vehicle_type} onChange={e => update("vehicle_type", e.target.value)} placeholder="e.g. Sedan, Honda City" /></label>
      <label className="field">Registration number <span className="field-optional">OPTIONAL</span><input value={form.vehicle_number} onChange={e => update("vehicle_number", e.target.value)} placeholder="Your vehicle registration" /></label>
      <label className="field">Choose a service<select value={form.service_id} onChange={e => update("service_id", e.target.value)}><option value="">I’ll decide with the team</option>{services.map(service => <option key={service.id} value={service.id}>{service.name} — ₹{Number(service.price).toLocaleString("en-IN")}</option>)}</select></label>
      <label className="field">Preferred date &amp; time<input required type="datetime-local" min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} value={form.booking_at} onChange={e => update("booking_at", e.target.value)} /></label>
      <label className="field full">Anything else we should know? <span className="field-optional">OPTIONAL</span><textarea maxLength={1000} value={form.notes} onChange={e => update("notes", e.target.value)} placeholder="Share a note about your car or preferred visit." /></label>
    </div>
    {message && <div className={`booking-message ${success ? "success" : "error"}`} role="status" aria-live="polite">{message}</div>}
    <button className="btn btn-primary booking-submit" type="submit" disabled={busy}>{busy ? "Sending your request…" : "Request a booking"}<svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
    <p className="form-footnote">A booking request is not a confirmed appointment. We’ll be in touch to confirm availability.</p>
  </form>;
}
