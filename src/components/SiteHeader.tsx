"use client";

import { useEffect, useState } from "react";

const links = [
  ["Services", "#services"], ["About", "#about"], ["Gallery", "#gallery"], ["Booking", "#booking"], ["Contact", "#contact"]
];

export function SiteHeader({ whatsappUrl }: { whatsappUrl: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
    <div className="container nav">
      <a className="brand" href="#home" onClick={() => setOpen(false)} aria-label="Shri Karni Car Wash home"><span className="brand-monogram">SK</span><span className="brand-name">SHRI KARNI<small>CAR WASH · JAIPUR</small></span></a>
      <nav className={`navlinks ${open ? "nav-open" : ""}`} aria-label="Main navigation">{links.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}</nav>
      <a className="btn btn-nav" href={whatsappUrl} target="_blank" rel="noreferrer"><span className="whatsapp-mark">↗</span> WhatsApp <span className="nav-phone">{/* Keeps the CTA compact on smaller screens. */}</span></a>
      <button className={`menu-toggle ${open ? "menu-open" : ""}`} type="button" aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open} onClick={() => setOpen(value => !value)}><span/><span/></button>
    </div>
  </header>;
}
