import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shri Karni Car Wash | Premium Car Care in Jaipur",
  description: "Bring back the showroom shine at Shri Karni Car Wash in Jhotwara, Jaipur. Explore our current services and request your next visit online.",
  openGraph: {
    title: "Shri Karni Car Wash | Premium Car Care in Jaipur",
    description: "Thoughtful car care, a finish you can feel. Visit us in Jhotwara, Jaipur.",
    type: "website"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
