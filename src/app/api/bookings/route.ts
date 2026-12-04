import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type BookingPayload = {
  service_id?: unknown;
  customer_name?: unknown;
  customer_phone?: unknown;
  customer_email?: unknown;
  vehicle_type?: unknown;
  vehicle_number?: unknown;
  booking_at?: unknown;
  notes?: unknown;
  website?: unknown;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function indiaDateTime(value: string) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return { date: "Unknown", time: "Unknown" };
  const date = new Date(timestamp + 5.5 * 60 * 60 * 1000);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const hour24 = date.getUTCHours();
  return {
    date: `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`,
    time: `${hour24 % 12 || 12}:${String(date.getUTCMinutes()).padStart(2, "0")} ${hour24 >= 12 ? "pm" : "am"}`
  };
}

async function sendBookingAlert(args: {
  recipient: string;
  customerName: string;
  customerPhone: string;
  service: string;
  vehicle: string;
  bookingAt: string;
  notes: string;
}) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME;
  const language = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en_US";
  const graphVersion = process.env.WHATSAPP_GRAPH_API_VERSION || "v27.0";

  if (!token || !phoneNumberId || !templateName) return false;

  const { date, time } = indiaDateTime(args.bookingAt);
  const response = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: args.recipient,
      type: "template",
      template: {
        name: templateName,
        language: { code: language },
        components: [{
          type: "body",
          parameters: [
            args.customerName,
            args.customerPhone,
            args.service,
            args.vehicle,
            date,
            time,
            args.notes
          ].map(value => ({ type: "text", text: value || "Not provided" }))
        }]
      }
    }),
    signal: AbortSignal.timeout(10000)
  });

  return response.ok;
}

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    return NextResponse.json({ error: "Booking service is not configured." }, { status: 503 });
  }

  let body: BookingPayload;
  try {
    body = await request.json() as BookingPayload;
  } catch {
    return NextResponse.json({ error: "Invalid booking request." }, { status: 400 });
  }

  // Honeypot field: normal visitors leave this hidden field empty.
  if (text(body.website)) return NextResponse.json({ error: "Invalid booking request." }, { status: 400 });

  const customerName = text(body.customer_name);
  const customerPhone = text(body.customer_phone);
  const customerEmail = text(body.customer_email);
  const vehicleType = text(body.vehicle_type);
  const vehicleNumber = text(body.vehicle_number);
  const bookingAt = text(body.booking_at);
  const notes = text(body.notes);
  const serviceId = text(body.service_id);
  const bookingTimestamp = new Date(bookingAt).getTime();

  if (customerName.length < 2 || customerName.length > 100 || !/^[+0-9() -]{8,18}$/.test(customerPhone) ||
      (customerEmail && (customerEmail.length > 254 || !/^\S+@\S+\.\S+$/.test(customerEmail))) ||
      vehicleType.length > 120 || vehicleNumber.length > 30 || notes.length > 1000 ||
      !Number.isFinite(bookingTimestamp) || bookingTimestamp <= Date.now() || serviceId.length > 100) {
    return NextResponse.json({ error: "Please review the booking details and try again." }, { status: 400 });
  }

  const supabase = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });

  const { error: insertError } = await supabase.from("bookings").insert({
    service_id: serviceId || null,
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_email: customerEmail || null,
    vehicle_type: vehicleType || null,
    vehicle_number: vehicleNumber || null,
    booking_at: new Date(bookingTimestamp).toISOString(),
    notes: notes || null
  });

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 400 });
  }

  const [{ data: settings }, serviceResult] = await Promise.all([
    supabase.from("business_settings").select("phone_digits").eq("id", true).maybeSingle(),
    serviceId ? supabase.from("services").select("name").eq("id", serviceId).maybeSingle() : Promise.resolve({ data: null, error: null })
  ]);

  let notificationSent = false;
  const recipient = settings?.phone_digits?.replace(/\D/g, "") || "";
  if (recipient) {
    try {
      notificationSent = await sendBookingAlert({
        recipient,
        customerName,
        customerPhone,
        service: serviceResult.data?.name || "Customer will decide with the team",
        vehicle: [vehicleType, vehicleNumber].filter(Boolean).join(" / ") || "Not provided",
        bookingAt,
        notes: notes || "None"
      });
    } catch {
      notificationSent = false;
    }
  }

  return NextResponse.json({ ok: true, notificationSent });
}
