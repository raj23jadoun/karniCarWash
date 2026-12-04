# Shri Karni Car Wash

Next.js + TypeScript + Tailwind + Supabase starter.

## Setup

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` to `https://fomwxzoxpaorfmqurejt.supabase.co`.
4. Set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your `sb_publishable_...` key.
5. Run `npm install`, then `npm run dev`.
6. Open http://localhost:3000.

Never put the Supabase `sb_secret_...` key in browser code, `.env.local` variables prefixed with `NEXT_PUBLIC_`, or source control.

## Admin setup

1. In Supabase Dashboard -> Authentication -> Users, create an admin user (email + password).
2. In SQL Editor, run the admin promotion statement below, replacing the email:
   ```sql
   update public.profiles p
   set role = 'admin'
   from auth.users u
   where p.id = u.id and u.email = 'YOUR_ADMIN_EMAIL';
   ```
3. Visit `/admin` and sign in.
4. Run `supabase/business_settings.sql` in the Supabase SQL Editor to create and seed the editable business settings table. Then use the **Business settings** tab in `/admin`.

The admin UI relies on RLS and `public.is_admin()`; the profile role must be changed by a trusted dashboard operator, never by a public signup flow.

## Database

The connected Supabase project already contains the app's bookings, services, and profiles tables. Review and run `supabase/manual_admin_access.sql` in the Supabase SQL Editor to lock down public booking reads and apply the admin-only dashboard policies; the script does not change the table schema. Add real services and their confirmed prices through the admin dashboard before customers can select them.

## WhatsApp booking alerts

Booking requests are saved first, then the server sends an alert to the number in `business_settings.phone_digits` through the WhatsApp Cloud API. To enable alerts, configure these server-only Vercel environment variables: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`, and `WHATSAPP_TEMPLATE_LANGUAGE` (defaults to `en_US`). The sender phone number ID and access token come from Meta's WhatsApp Cloud API setup. Create and get approval for a message template named `new_booking_alert` with seven body placeholders for customer name, phone, service, vehicle, date, time and notes. Set the template name/language to match your approved template. Keep the Cloud API sender number separate from the business recipient number in Business Settings.

## Current scope

- Public service listing
- Customer booking request submission
- WhatsApp click-to-chat
- Google Maps location embed
- Admin sign-in, booking status updates, service create/edit/activate
- Payments are not wired yet; integrate Razorpay only after its account credentials and server-side order verification are configured.
