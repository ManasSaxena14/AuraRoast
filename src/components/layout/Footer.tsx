import Link from 'next/link';
import { FOOTER_NAV } from '@/config/site';
import { FOOTER_NOTE } from '@/data/content';
import { CITIES, DEFAULT_STORE } from '@/data/stores';
import { Reveal } from '@/components/motion/Reveal';
import { Logo } from './Logo';
import { FooterLive } from './FooterLive';
import { FooterWordmark } from './FooterWordmark';
import { FooterCta } from './FooterCta';

/**
 * The footer, in three registers: an invitation (the CTA band), the index
 * (brand, live status, every link, the cities), and the signature (the
 * wordmark and the small print). Quiet type, generous space, one moving
 * thing — the wordmark — which is how a house brand signs off.
 */
export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="shell">
        {/* ── Invitation (steps aside mid-order) ─────────────────── */}
        <FooterCta />

        {/* ── Index ───────────────────────────────────────────────── */}
        <div className="footer__grid">
          <Reveal variant="rise" className="footer__brand">
            <Logo size={38} tagline className="logo--lg" />
            <p className="muted footer__about">
              Roasted in Koramangala every Tuesday and Friday, on a truck to all twelve rooms the
              same week. Every bag carries a roast date, never a best-before.
            </p>
            <FooterLive />
            <dl className="footer__contact">
              <div>
                <dt>Flagship</dt>
                <dd>{DEFAULT_STORE.address}</dd>
              </div>
              <div>
                <dt>Roastery</dt>
                <dd>Koramangala, Bengaluru · roasting Tuesday &amp; Friday</dd>
              </div>
            </dl>
          </Reveal>

          <Reveal variant="stagger" stagger={0.06} className="footer__cols">
            {FOOTER_NAV.map((col) => (
              <nav key={col.title} className="footer__col" aria-label={col.title}>
                <p className="footer__heading">{col.title}</p>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} className="footer__link">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
            <nav className="footer__col" aria-label="Cities">
              <p className="footer__heading">Cities</p>
              <ul>
                {CITIES.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/stores?city=${c.slug}`} className="footer__link">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </Reveal>
        </div>
      </div>

      {/* ── Signature ─────────────────────────────────────────────── */}
      <FooterWordmark />

      <div className="shell">
        <div className="footer__bottom">
          <p className="mono">© {year} Aura Roast Coffee · Atmospheric craft, pure origin</p>
          <ul className="footer__legal">
            <li>
              <span className="footer__pay">Cash · UPI · No card data stored</span>
            </li>
            <li>
              <Link href="/credits" className="footer__link">
                Credits
              </Link>
            </li>
            <li>
              <Link href="/admin" className="footer__link">
                Staff
              </Link>
            </li>
          </ul>
        </div>
        <p className="footer__attribution">{FOOTER_NOTE}</p>
      </div>
    </footer>
  );
}
