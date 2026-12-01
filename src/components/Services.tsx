"use client";

import { useEffect, useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type Service = { id: string; name: string; description: string | null; price: number; duration_minutes: number | null };
const foamWashImage = "photo-1657655914656-453ce9ee519d";
const exteriorFinishImage = "photo-1503376780353-7e6692767b70";
const interiorCleaningImage = "https://images.unsplash.com/photo-1771491237209-b89bc7290588?auto=format&fit=crop&w=1000&q=85";

function imageForService(name: string) {
  const serviceName = name.toLowerCase();
  if (serviceName.includes("interior") || serviceName.includes("dashboard") || serviceName.includes("deep clean")) return interiorCleaningImage;
  if (serviceName.includes("wax") || serviceName.includes("polish") || serviceName.includes("detail")) return exteriorFinishImage;
  return foamWashImage;
}

export function Services() {
  const [items, setItems] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    async function load() {
      if (!supabaseConfigured || !supabase) { setLoading(false); return; }
      const { data, error } = await supabase.from("services").select("id,name,description,price,duration_minutes").eq("is_active", true).order("display_order");
      if (!error && data) setItems(data as Service[]);
      else setLoadError(true);
      setLoading(false);
    }
    void load();
  }, []);

  if (loading) return <div className="service-grid" aria-label="Loading services">{[1, 2, 3].map(item => <div className="service-skeleton" key={item} />)}</div>;
  if (!supabaseConfigured) return <div className="catalogue-notice">Connect Supabase to view the current service catalogue.</div>;
  if (loadError) return <div className="catalogue-notice">We couldn’t load the service catalogue right now. Please contact us on WhatsApp for current services and prices.</div>;
  if (!items.length) return <div className="catalogue-notice">Our service list is being updated. Please contact us on WhatsApp for current services and prices.</div>;

  return <div className="service-grid">{items.map((item, index) => {
    const image = imageForService(item.name);
    const imageUrl = image.startsWith("https://") ? image : `https://images.unsplash.com/${image}?auto=format&fit=crop&w=900&q=80`;
    return <article className="service-card" key={item.id}>
    <div className="service-image-wrap"><img src={imageUrl} alt={`${item.name} service`} loading="lazy" /><span className="service-count">{String(index + 1).padStart(2, "0")}</span></div>
    <div className="service-card-copy"><div className="service-card-top"><span className="service-kicker">SHRI KARNI CARE</span>{item.duration_minutes && <span className="service-duration">{item.duration_minutes} MIN</span>}</div><h3>{item.name}</h3><p>{item.description || "A considered clean and finish, tailored to your car."}</p><div className="service-card-bottom"><span className="service-price">₹{Number(item.price).toLocaleString("en-IN")}</span><a href="#booking" aria-label={`Book ${item.name}`}><svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></a></div></div>
  </article>;
  })}</div>;
}
