'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { HeroScrub } from '@/components/motion/HeroScrub';
import { SteamCanvas } from '@/components/motion/SteamCanvas';
import { scrollTo } from '@/components/motion/SmoothScroll';
import { HERO } from '@/data/content';
import { SEED_DISC, SEED_SEAM } from '@/components/layout/Logo';

export function Hero() {
  const [brandRevealed, setBrandRevealed] = useState(false);
  const [brandSeen, setBrandSeen] = useState(false);

  /* One-time brand reveal on fresh sessions. Gated by sessionStorage so
     revisiting the page within the same tab does not replay it. */
  useEffect(() => {
    try {
      if (sessionStorage.getItem('aura.brand') === '1') {
        setBrandRevealed(true);
        setBrandSeen(true);
        return;
      }
    } catch { /* unavailable */ }

    // Both timers are tracked here: a cleanup returned from inside a setTimeout
    // callback is never called by anything, so the second one used to outlive
    // the component and setState on an unmounted tree.
    let end: ReturnType<typeof setTimeout> | undefined;
    const t = setTimeout(() => {
      setBrandRevealed(true);
      try {
        sessionStorage.setItem('aura.brand', '1');
      } catch {
        /* private mode — replaying the gate is better than throwing here */
      }
      end = setTimeout(() => setBrandSeen(true), 900);
    }, 200);

    return () => {
      clearTimeout(t);
      clearTimeout(end);
    };
  }, []);

  return (
    <>
      {/* Brand reveal gate — first load only, ~800ms.
          Kept mounted and toggled by attribute. Mounting it conditionally makes
          React insert a sibling immediately before the pinned hero, which GSAP
          has already moved into a pin-spacer — the NotFoundError crash that took
          the whole homepage down. See HeroScrub.tsx. */}
      <div className="brand-gate" data-active={brandRevealed && !brandSeen ? 'true' : undefined} aria-hidden="true">
        <div className="brand-gate__inner">
          {/* The Seed lands as a whole cherry, then the seam opens. The gate's
              ground is the page colour, so the seam can be drawn in it. */}
          <svg viewBox="0 0 64 64" width="84" height="84" className="brand-gate__logo">
            <path d={SEED_DISC} fill="var(--accent-fill-hi)" className="brand-gate__disc" />
            <path d={SEED_SEAM} fill="var(--bg)" className="brand-gate__seam" />
          </svg>
          <p className="brand-gate__wordmark">Aura Roast</p>
        </div>
      </div>

      <HeroScrub
        overlay={
          <>
            <SteamCanvas density={16} />
            <div className="hero__copy" data-hero-copy>
              <div className="hero__copy-inner">
                <div className="hero__stack">
                  <p className="eyebrow">{HERO.eyebrow}</p>
                  {/* The LCP element. It is NEVER animated — the content around
                      it reveals instead (§14.3, §16.2). */}
                  <h1 className="hero__title">
                    <span>{HERO.headlineLines[0]}</span>
                    <span>{HERO.headlineLines[1]}</span>
                  </h1>
                  <div className="hero__aside">
                    <p className="hero__sub">{HERO.sub}</p>
                    {/* Keyboard-reachable BEFORE the scrub finishes. A pin must
                        never trap a keyboard user in a decorative sequence (§17.4). */}
                    <div className="hero__ctas">
                      <Link href={HERO.primaryCta.href} className="btn btn--light btn--lg" prefetch>
                        {HERO.primaryCta.label}
                      </Link>
                      <Link href={HERO.secondaryCta.href} className="btn btn--outline btn--lg" prefetch>
                        {HERO.secondaryCta.label}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              className="hero__scroll"
              onClick={() => scrollTo('#after-hero', -80)}
              aria-label={`${HERO.scrollHint}: skip the sequence and read on`}
            >
              <span className="hero__scroll-line" aria-hidden="true" />
              {HERO.scrollHint}
            </button>
          </>
        }
      />
    </>
  );
}
