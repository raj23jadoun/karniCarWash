"use client";

import { useEffect, useState } from "react";

export function ScrollCar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        setProgress(scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return <div className="scroll-road" aria-hidden="true">
    <span className="road-line" />
    <span className="road-progress" style={{ width: `${progress * 100}%` }} />
    <span className="scroll-car" style={{ left: `${progress * 100}%`, "--wheel-turn": `${progress * 1440}deg` } as React.CSSProperties}>
      <svg viewBox="0 0 56 26" fill="none">
        <path className="car-shadow" d="M5 20h46v3H5z" />
        <path className="car-body" d="m8 17 2.4-5.5c.6-1.4 1.8-2.4 3.3-2.7l5.2-.9 4-4.2A4.5 4.5 0 0 1 26.2 2h10.5c1.4 0 2.7.7 3.5 1.8l4.4 6 4.4 1.6c1.5.6 2.5 2 2.5 3.6V19H8v-2Z" />
        <path className="car-window" d="m21 9.2 3.4-3.6c.5-.5 1.1-.8 1.8-.8h9.7c.7 0 1.4.4 1.8.9l3 4.1H21Z" />
        <path className="car-highlight" d="M11 15h4m28 0h3" />
        <circle className="car-wheel" cx="17" cy="19" r="3.2" />
        <circle className="car-wheel" cx="43" cy="19" r="3.2" />
        <circle className="car-hub" cx="17" cy="19" r="1.1" />
        <circle className="car-hub" cx="43" cy="19" r="1.1" />
      </svg>
    </span>
  </div>;
}
