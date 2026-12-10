'use client';
/**
 * <AutoReveal> — the site-wide arrival for content that has no <Reveal> of its
 * own: menu rows, store rows, cards, FAQ entries, guide steps, stats, footer
 * columns, section headings and editorial photographs, on every route.
 *
 * Why the Web Animations API and not GSAP or classes:
 *   · `element.animate()` never writes to the `style` or `class` attribute,
 *     so it cannot disagree with server-rendered markup — no hydration
 *     mismatch, even on a node React has not hydrated yet;
 *   · nothing is hidden by CSS. A block is only held back if it is still
 *     below the fold when the page settles, so with JavaScript off, slow, or
 *     failed, every word is on the page;
 *   · blocks that enter together are staggered as one batch (capped at
 *     420ms), so a list arrives as a sequence and a single card arrives alone.
 *
 * Reduced motion: does nothing at all — content is simply there.
 */
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/** Content blocks, in order of how they read. A block nested in another
    target arrives with its parent, not on its own. */
const BLOCKS = [
  '.section-head',
  '.drink-row',
  '.drink-card',
  '.pairing-card',
  '.store-row',
  '.faq-item',
  '.card',
  '.stat',
  '.origin-tile',
  '.guide-card',
  '.guide-step',
  '.credit',
  '.step',
  '.builder-group',
  '.subscribe-card',
  '.table-scroll',
  '.about-belief',
  '.status-page__body',
  '.footer__col',
  '.footer__brand',
].join(',');

/** Headings that are not inside a block arrive on their own, softer. */
const HEADINGS = 'main h2, main h3';

/** Photographs wipe open rather than fade. */
const MEDIA = '.manifesto__media, .about-belief__media, .drink-detail__hero, .origin-mini__map';

/** Regions that own their motion, or must never move. */
const EXCLUDE =
  '[data-reveal], .split, .hero, .brand-gate, .sequence, .pinned, .header, .drawer, .modal, .toast-region, .toast, .barista, .wordmark, .leaflet-container, .builder-summary, .origins-map, .roast-stage, .page-head, [data-no-auto]';

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

type Kind = 'block' | 'heading' | 'media';

const FROM: Record<Kind, Keyframe> = {
  block: { opacity: 0, transform: 'translate3d(0, 28px, 0)' },
  heading: { opacity: 0, transform: 'translate3d(0, 18px, 0)', filter: 'blur(8px)' },
  media: { clipPath: 'inset(100% 0% 0% 0%)', transform: 'scale(1.06)' },
};
const TO: Record<Kind, Keyframe> = {
  block: { opacity: 1, transform: 'translate3d(0, 0, 0)' },
  heading: { opacity: 1, transform: 'translate3d(0, 0, 0)', filter: 'blur(0px)' },
  media: { clipPath: 'inset(0% 0% 0% 0%)', transform: 'scale(1)' },
};
const DURATION: Record<Kind, number> = { block: 760, heading: 820, media: 1100 };

export function AutoReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined' || !('animate' in Element.prototype)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const held = new Map<Element, { kind: Kind; hold: Animation }>();
    const seen = new WeakSet<Element>();

    const io = new IntersectionObserver(
      (entries) => {
        const arriving = entries
          .filter((e) => e.isIntersecting && held.has(e.target))
          .map((e) => e.target)
          .sort((a, b) =>
            a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
          );
        arriving.forEach((el, i) => {
          const entry = held.get(el);
          if (!entry) return;
          held.delete(el);
          io.unobserve(el);
          const { kind, hold } = entry;
          const delay = Math.min(i * 70, 420);
          el.animate([FROM[kind], TO[kind]], {
            duration: DURATION[kind],
            delay,
            easing: EASE,
            fill: 'backwards',
          });
          hold.cancel();
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
    );

    const claim = (el: Element, kind: Kind) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (el.closest(EXCLUDE)) return;
      const r = el.getBoundingClientRect();
      // Already on screen (or not laid out): leave it exactly as it is.
      if (r.height === 0 || r.top < window.innerHeight * 0.94) return;
      const hold = el.animate([FROM[kind], FROM[kind]], { duration: 1, fill: 'forwards' });
      held.set(el, { kind, hold });
      io.observe(el);
    };

    const scan = () => {
      const main = document.querySelector('main');
      const root = document.body;
      root.querySelectorAll(BLOCKS).forEach((el) => {
        // Arrive with the outermost block only.
        const parent = el.parentElement?.closest(BLOCKS);
        if (parent && parent !== el) return;
        claim(el, 'block');
      });
      main?.querySelectorAll(MEDIA).forEach((el) => {
        if (el.parentElement?.closest(BLOCKS)) return;
        claim(el, 'media');
      });
      main?.querySelectorAll(HEADINGS).forEach((el) => {
        if (el.closest(BLOCKS) || el.closest(MEDIA)) return;
        claim(el, 'heading');
      });
    };

    // After the route has painted and the page intro has started.
    let t = window.setTimeout(scan, 120);
    // Streamed sections and client lists arrive later: pick them up too.
    const mo = new MutationObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(scan, 160);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(t);
      mo.disconnect();
      io.disconnect();
      held.forEach(({ hold }) => hold.cancel());
      held.clear();
    };
  }, [pathname]);

  return null;
}
