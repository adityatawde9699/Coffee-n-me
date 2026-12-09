"use client";

import { useEffect, useState } from "react";

// Coffee-surface y-range inside the cup outline below, used to drive the fill.
const CUP_TOP = 10;
const CUP_BOTTOM = 21;

/**
 * Signature reading-progress indicator: a thin caramel line across the top
 * (functional, expected UX) plus a small floating coffee cup that fills as
 * you read and reveals steam once you've reached the end — doubling as a
 * back-to-top button. Ties the "brewing" theme directly to the act of
 * reading, rather than a generic progress bar.
 */
export function ReadingProgressCup() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function update() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      setProgress(pct);
      setVisible(window.scrollY > window.innerHeight * 0.6);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const fillY = CUP_BOTTOM - progress * (CUP_BOTTOM - CUP_TOP);
  const done = progress > 0.97;

  return (
    <>
      {/* Scales instead of animating width, so it stays on the compositor */}
      <div className="pointer-events-none fixed left-0 top-0 z-[60] h-0.5 w-full" aria-hidden="true">
        <div
          className="h-full w-full origin-left bg-primary"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label={`Back to top — ${Math.round(progress * 100)}% read`}
        tabIndex={visible ? 0 : -1}
        aria-hidden={!visible}
        className={`fixed bottom-6 right-6 z-50 grid h-12 w-12 place-items-center rounded-full border border-border bg-card shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-[opacity,transform,border-color] duration-300 ease-out hover:border-foreground/20 active:scale-[0.97] ${
          visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
        }`}
      >
        <svg viewBox="0 0 32 32" className="w-6 h-6" role="img" aria-hidden="true">
          <defs>
            <clipPath id="cup-interior-clip">
              <path d="M8.6 12 L9.9 21 Q10.2 23 16 23 Q21.8 23 22.1 21 L23.4 12 Z" />
            </clipPath>
          </defs>

          {/* Coffee fill, clipped to the cup's interior */}
          <rect
            x="8"
            y={fillY}
            width="16"
            height={Math.max(0, CUP_BOTTOM - fillY + 2)}
            fill="hsl(var(--primary))"
            clipPath="url(#cup-interior-clip)"
            className="transition-[y,height] duration-150 ease-out"
          />

          {/* Cup + handle outline */}
          <path
            d="M7.6 13 L9.2 22 Q9.5 24 16 24 Q22.5 24 22.8 22 L24.4 13 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-foreground/70"
          />
          <path
            d="M23 15.2 Q27.4 15.2 27.4 18.6 Q27.4 22 23 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-foreground/70"
          />

          {/* Steam, revealed once the cup is full */}
          <g
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            className={`text-primary transition-opacity duration-500 ease-out ${done ? "opacity-80" : "opacity-0"}`}
          >
            <path d="M13 11 Q11.4 8.4 13 5.8" />
            <path d="M17 11 Q15.4 7.8 17 5.2" />
          </g>
        </svg>
      </button>
    </>
  );
}
