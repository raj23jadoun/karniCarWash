import { defaultBusiness, type BusinessSettings } from "@/lib/business";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BookingForm } from "@/components/BookingForm";
import { Services } from "@/components/Services";
import { Reveal } from "@/components/Reveal";
import { SiteHeader } from "@/components/SiteHeader";
import { ScrollCar } from "@/components/ScrollCar";

const photo = (id: string, width = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

const gallery = [
  { src: "photo-1657655914656-453ce9ee519d", label: "A fresh foam wash", size: "gallery-wide" },
  { src: "https://images.unsplash.com/photo-1771491237209-b89bc7290588?auto=format&fit=crop&w=1000&q=85", label: "Interior cleaning, down to the details", size: "" },
  { src: "photo-1492144534655-ae79c964c9d7", label: "A polished exterior finish", size: "" },
  { src: "photo-1493238792000-8113da705763", label: "Clean, cared-for and ready to go", size: "gallery-tall" }
];

const reviews = [
  { name: "Tushar Bhardwaj", detail: "Local Guide · 12 reviews", quote: "Excellent car wash. Must come Anytime a day or night.", tag: "Car wash & polishing" },
  { name: "Hanuman", detail: "1 review", quote: "Car washing at Shri Karni Car Wash is done in a very satisfactory manner.", tag: "Satisfying service" },
  { name: "Mithlesh Kumar", detail: "1 review", quote: "Gud cleaning. Staff is very good also 👍", tag: "Cleaning & staff" },
  { name: "Abhay Thakur", detail: "2 reviews", quote: "Here u can go for bike ,car , auto etc every type of vehicle", tag: "All types of vehicles" },
  { name: "VIKAS KUMAR", detail: "1 review · 9 photos", quote: "Interior dryclean is awesome 👍😎", tag: "Interior cleaning" },
  { name: "Sai Kumar", detail: "1 review", quote: "Next level work I have experienced ever", tag: "Great experience" }
];

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function SparkIcon() {
  return <svg aria-hidden="true" viewBox="0 0 40 40" fill="none"><path d="M20 3.5 23.9 16l12.6 4-12.6 4L20 36.5 16.1 24 3.5 20l12.6-4L20 3.5Z" stroke="currentColor" strokeWidth="1.5"/><path d="m31 3 1.4 4.6L37 9l-4.6 1.4L31 15l-1.4-4.6L25 9l4.6-1.4L31 3Z" fill="currentColor"/></svg>;
}

export default async function Home() {
  let business: BusinessSettings = defaultBusiness;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase.from("business_settings").select("name,hindi_name,phone_display,phone_digits,address,maps_query").eq("id", true).maybeSingle();
      if (data) business = {
        name: data.name,
        hindiName: data.hindi_name,
        phoneDisplay: data.phone_display,
        phoneDigits: data.phone_digits,
        address: data.address,
        mapsQuery: data.maps_query
      };
    } catch {
      // Keep the current site details available until the optional settings table is configured.
    }
  }
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.mapsQuery)}`;
  const whatsappUrl = `https://wa.me/${business.phoneDigits}?text=${encodeURIComponent("Hello, I would like to enquire about car care services.")}`;

  return <div className="site-shell">
    <SiteHeader whatsappUrl={whatsappUrl} />
    <ScrollCar />
    <main>
      <section className="hero" id="home">
        <div className="hero-backdrop" aria-hidden="true" />
        <div className="hero-grid container">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> Jhotwara · Jaipur</div>
            <h1>Bring Back the<br /><span>Showroom Shine.</span></h1>
            <p>From foam and exterior washes to deep interior cleaning, dashboard polishing, waxing and detailing, find the care your car needs.</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#booking">Book Your Wash <ArrowIcon /></a>
              <a className="btn btn-ghost" href="#services">Explore Services <span className="play-icon">↘</span></a>
            </div>
            <div className="hero-note"><span className="note-dot" /> Local care. A finish worth coming back for.</div>
          </div>
          <div className="hero-visual">
            <div className="hero-image" role="img" aria-label="A car receiving a professional foam wash" />
            <div className="hero-image-shade" />
            <div className="image-caption"><span>01 / THE FINISH</span><span>Made to be noticed.</span></div>
            <div className="hero-orbit" aria-hidden="true"><svg className="karni-emblem" viewBox="0 0 64 64" fill="none"><path className="emblem-shield" d="M32 4.5 53 16v20.5c0 10.8-8.5 18.5-21 23C19.5 55 11 47.3 11 36.5V16L32 4.5Z"/><path className="emblem-k" d="M27 18v28m1-14 15-14M28 32l15 14"/></svg></div>
            <div className="hero-image-tag"><span className="tag-mark">SK</span><span>CARE IN<br />EVERY DETAIL</span></div>
          </div>
        </div>
        <div className="hero-bottom container"><span>CRAFTED FOR THE DRIVE</span><span className="hero-bottom-rule"/><span>SCROLL TO DISCOVER ↓</span></div>
      </section>

      <section className="intro-strip">
        <div className="container intro-inner"><span className="intro-label">SHRI KARNI CAR WASH</span><p>Because the drive feels different when your car looks its best.</p><a href="#about" aria-label="Discover our approach"><ArrowIcon /></a></div>
      </section>

      <section className="section services-section" id="services">
        <div className="container">
          <Reveal className="section-heading-row">
            <div><div className="eyebrow"><span className="eyebrow-line" /> CARE, YOUR WAY</div><h2>Made for your<br /><span>kind of shine.</span></h2></div>
            <p className="section-intro">From a quick refresh to a little extra attention, find the right care for your car. Every service and price is shared directly from our current catalogue.</p>
          </Reveal>
          <Services />
        </div>
      </section>

      <section className="about-section section" id="about">
        <div className="container about-grid">
          <Reveal className="about-image-wrap">
            <div className="about-image" role="img" aria-label="Close-up of a freshly detailed car bodywork" />
            <div className="about-image-caption"><span>THE SHRI KARNI APPROACH</span><span>Care that shows.</span></div>
          </Reveal>
          <Reveal className="about-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> A BETTER KIND OF CLEAN</div>
            <div className="about-title-row"><h2>Good care.<br /><span>Beautifully done.</span></h2><div className="about-location-card"><span className="location-card-mark">SK</span><span className="location-card-kicker">YOUR NEIGHBOURHOOD STUDIO</span><strong>Jhotwara,<br />Jaipur.</strong><span className="location-card-rule"/><span className="location-card-caption">SHRI KARNI CAR WASH</span></div></div>
            <p className="about-lede">A car is part of your everyday. We believe caring for it should feel easy, personal, and worth the visit.</p>
            <div className="feature-list">
              <div className="feature-item"><span className="feature-number">01</span><div><h3>Exterior &amp; foam wash</h3><p>Exterior wash, foam wash and full body wash for your car.</p></div></div>
              <div className="feature-item"><span className="feature-number">02</span><div><h3>Interior cleaning</h3><p>Interior and deep cleaning, plus dashboard polishing.</p></div></div>
              <div className="feature-item"><span className="feature-number">03</span><div><h3>Waxing &amp; detailing</h3><p>Waxing and detailing to complete your car care visit.</p></div></div>
            </div>
            <a className="text-link" href="#booking">Plan your visit <ArrowIcon /></a>
          </Reveal>
        </div>
      </section>

      <section className="gallery-section section" id="gallery">
        <div className="container">
          <Reveal className="gallery-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> THE FINER DETAILS</div><h2>A closer look<br /><span>at the finish.</span></h2></div><p>Clean lines. Deep gloss. That just-detailed feeling.</p></Reveal>
          <div className="gallery-grid">{gallery.map((item, index) => <Reveal key={item.src} className={`gallery-item ${item.size}`}><img src={item.src.startsWith("https://") ? item.src : photo(item.src, 1000)} alt={item.label} loading="lazy" /><div className="gallery-overlay"><span>0{index + 1}</span><span>{item.label}</span></div></Reveal>)}</div>
        </div>
      </section>

      <section className="reviews-section section" id="reviews">
        <div className="container">
          <Reveal className="reviews-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> KIND WORDS, REAL PEOPLE</div><h2>Good words<br /><span>travel.</span></h2></div><div className="reviews-rating"><span className="review-stars" aria-label="Five out of five stars">★★★★★</span><span>5-star reviews on Google</span></div></Reveal>
          <div className="reviews-grid">{reviews.map((review, index) => <Reveal key={review.name} className="review-card" delay={index % 3 * 70}>
            <div className="review-card-top"><span className="review-stars" aria-label="Five out of five stars">★★★★★</span><span className="google-wordmark" aria-label="Google review">G</span></div>
            <blockquote>“{review.quote}”</blockquote>
            <div className="review-card-bottom"><div><strong>{review.name}</strong><span>{review.detail}</span></div><span className="review-tag">{review.tag}</span></div>
          </Reveal>)}</div>
          <p className="reviews-note">Customer comments shared from Google reviews. Reviews shown as provided.</p>
        </div>
      </section>

      <section className="booking-section section" id="booking">
        <div className="booking-glow" aria-hidden="true" />
        <div className="container booking-grid">
          <Reveal className="booking-copy"><div className="eyebrow"><span className="eyebrow-line" /> YOUR NEXT VISIT</div><h2>Make time<br />for <span>the shine.</span></h2><p>Tell us a little about your car and when you’d like to visit. We’ll get back to you to confirm the details.</p><div className="booking-contact"><span className="contact-icon">↗</span><div><span>Prefer a quick chat?</span><a href={whatsappUrl} target="_blank" rel="noreferrer">Message us on WhatsApp</a></div></div></Reveal>
          <Reveal className="booking-form-wrap"><div className="form-heading"><div><span className="form-step">01 / BOOKING REQUEST</span><h3>Let’s get you booked.</h3></div><SparkIcon /></div><BookingForm /></Reveal>
        </div>
      </section>

      <section className="contact-section section" id="contact">
        <div className="container">
          <Reveal className="contact-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> COME ON OVER</div><h2>Good care, close<br /><span>to home.</span></h2></div><p>We’re right here in Jhotwara. Get in touch or find your way over on Google Maps.</p></Reveal>
          <div className="contact-grid">
            <Reveal className="contact-card"><span className="contact-index">01 — SAY HELLO</span><h3>Let’s talk cars.</h3><p>{business.phoneDisplay}</p><a className="text-link" href={whatsappUrl} target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowIcon /></a></Reveal>
            <Reveal className="contact-card"><span className="contact-index">02 — FIND THE STUDIO</span><h3>We’re in Jhotwara.</h3><p>{business.address}</p><a className="text-link" href={mapsUrl} target="_blank" rel="noreferrer">Get directions <ArrowIcon /></a></Reveal>
          </div>
          <Reveal className="map-frame"><iframe title="Shri Karni Car Wash location map" src={`https://www.google.com/maps?q=${encodeURIComponent(business.mapsQuery)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></Reveal>
        </div>
      </section>
    </main>
    <footer className="site-footer"><div className="container footer-main"><a className="brand" href="#home"><span className="brand-monogram">SK</span><span className="brand-name">SHRI KARNI<small>CAR WASH · JAIPUR</small></span></a><p>Made for the love of a beautiful drive.</p><a className="footer-top" href="#home">BACK TO TOP ↑</a></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} {business.name}. {business.hindiName}</span><div><a href="#services">Services</a><a href="#booking">Booking</a><a href="/admin">Admin</a></div></div></footer>
  </div>;
}
