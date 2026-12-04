"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BusinessSettings } from "@/lib/business";

const allowedStatuses = ["pending", "confirmed", "in_progress", "completed", "cancelled"] as const;
type AdminResult = { ok: boolean; message: string };

export type WashRecordInput = {
  served_on: string; customer_name: string; customer_phone: string; vehicle_type: string;
  vehicle_number: string; service_name: string; amount: number; payment_method: string; notes: string;
};

async function getAdminClient() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") return null;
  return supabase;
}

export async function updateBookingStatus(id: string, status: string): Promise<AdminResult> {
  if (!id || id.length > 100 || !allowedStatuses.includes(status as typeof allowedStatuses[number])) {
    return { ok: false, message: "Choose a valid booking status." };
  }

  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, message: "Your admin session has expired. Sign in again." };

  const { data, error } = await supabase
    .from("bookings")
    .update({ status })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, message: error.message };
  if (!data) return { ok: false, message: "Booking was not found or the database policy denied the update." };

  revalidatePath("/admin");
  return { ok: true, message: "Booking status updated." };
}

export async function addWashRecord(formData: FormData): Promise<AdminResult> {
  const row = {
    served_on: String(formData.get("served_on") ?? ""),
    customer_name: String(formData.get("customer_name") ?? "").trim(),
    customer_phone: String(formData.get("customer_phone") ?? "").trim(),
    vehicle_type: String(formData.get("vehicle_type") ?? "").trim(),
    vehicle_number: String(formData.get("vehicle_number") ?? "").trim().toUpperCase(),
    service_name: String(formData.get("service_name") ?? "").trim(),
    amount: Number(formData.get("amount")),
    payment_method: String(formData.get("payment_method") ?? "cash"),
    notes: String(formData.get("notes") ?? "").trim()
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.served_on) || row.customer_name.length > 120 || row.customer_phone.length > 30 || row.vehicle_type.length > 80 || row.vehicle_number.length > 20 || !row.service_name || row.service_name.length > 120 || !Number.isFinite(row.amount) || row.amount < 0 || row.amount > 1000000 || !["cash", "upi", "card", "other"].includes(row.payment_method) || row.notes.length > 500) {
    return { ok: false, message: "Check the required fields and enter a valid wash amount." };
  }
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, message: "Your admin session has expired. Sign in again." };
  const { error } = await supabase.from("wash_records").insert(row);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin");
  return { ok: true, message: "Wash entry saved." };
}

export async function getWashRecords(from: string, to: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) return { ok: false as const, message: "Choose a valid date range.", records: [] };
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false as const, message: "Your admin session has expired. Sign in again.", records: [] };
  const { data, error } = await supabase.from("wash_records").select("id,served_on,customer_name,customer_phone,vehicle_type,vehicle_number,service_name,amount,payment_method,notes,created_at").gte("served_on", from).lte("served_on", to).order("served_on", { ascending: false }).order("created_at", { ascending: false });
  if (error) return { ok: false as const, message: error.message, records: [] };
  return { ok: true as const, message: "", records: data ?? [] };
}

export async function addService(formData: FormData): Promise<AdminResult> {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const rawPrice = String(formData.get("price") ?? "").trim();
  const rawDuration = String(formData.get("duration_minutes") ?? "").trim();
  const price = Number(rawPrice);
  const duration = rawDuration ? Number(rawDuration) : null;

  if (name.length < 2 || name.length > 120 || !rawPrice || !Number.isFinite(price) || price < 0) {
    return { ok: false, message: "Enter a service name and a valid non-negative price." };
  }
  if (description.length > 1000 || (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 10000))) {
    return { ok: false, message: "Check the description and duration values." };
  }

  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, message: "Your admin session has expired. Sign in again." };

  const { error } = await supabase.from("services").insert({
    name,
    description: description || null,
    price,
    duration_minutes: duration
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true, message: "Service added." };
}

export async function setServiceActive(id: string, isActive: boolean): Promise<AdminResult> {
  if (!id || id.length > 100 || typeof isActive !== "boolean") {
    return { ok: false, message: "Choose a valid service." };
  }

  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, message: "Your admin session has expired. Sign in again." };

  const { data, error } = await supabase
    .from("services")
    .update({ is_active: isActive })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, message: error.message };
  if (!data) return { ok: false, message: "Service was not found or the database policy denied the update." };

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true, message: "Service visibility updated." };
}

export async function updateBusinessSettings(values: BusinessSettings): Promise<AdminResult> {
  const settings = {
    name: values.name.trim(),
    hindi_name: values.hindiName.trim(),
    phone_display: values.phoneDisplay.trim(),
    phone_digits: values.phoneDigits.replace(/\D/g, ""),
    address: values.address.trim(),
    maps_query: values.mapsQuery.trim()
  };

  if (!settings.name || settings.name.length > 120 || settings.hindi_name.length > 120 ||
      !settings.phone_display || settings.phone_display.length > 30 ||
      !/^\d{8,15}$/.test(settings.phone_digits) ||
      !settings.address || settings.address.length > 500 ||
      !settings.maps_query || settings.maps_query.length > 300) {
    return { ok: false, message: "Check all fields. WhatsApp number must include country code and 8–15 digits." };
  }

  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, message: "Your admin session has expired. Sign in again." };

  const { error } = await supabase.from("business_settings").update({ ...settings, updated_at: new Date().toISOString() }).eq("id", true);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, message: "Business settings saved." };
}

export async function adminSignOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/admin");
  redirect("/admin");
}
