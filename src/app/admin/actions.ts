"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BusinessSettings } from "@/lib/business";

const allowedStatuses = ["pending", "confirmed", "in_progress", "completed", "cancelled"] as const;
type AdminResult = { ok: boolean; message: string };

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
