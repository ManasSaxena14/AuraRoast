'use client';
/**
 * The header lives OUTSIDE <PageTransition> — it persists across navigation
 * and must never be part of the transition snapshot (§13.3).
 *
 * Global behaviours (§14.6): sticky fade past 80px, where the backdrop blur
 * and the --bg-2/80 background appear together, plus the scroll-progress
 * Halo which is driven by CSS scroll timeline, not JS.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { NAV } from '@/config/site';
import { useCart } from '@/components/cart/CartProvider';
import { formatMoneyShort } from '@/domain/money';
import { FREE_DELIVERY_THRESHOLD } from '@/domain/pricing';
import { AccountLink } from './AccountLink';
import { Logo } from './Logo';

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [announceDismissed, setAnnounceDismissed] = useState(false);
  const scrolledRef = useRef(false);
  const pathname = usePathname();
  const { count, open } = useCart();

  useEffect(() => {
    try {
      setAnnounceDismissed(localStorage.getItem('aura.announce') === '1');
    } catch { /* unavailable */ }
  }, []);

  /* Sticky bars below the header (the menu filter) need to know whether the
     announcement strip is adding height above them. */
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--announce-offset',
      announceDismissed ? '0px' : 'var(--announce-h)',
    );
  }, [announceDismissed]);

  const dismissAnnounce = () => {
    setAnnounceDismissed(true);
    try { localStorage.setItem('aura.announce', '1'); } catch { /* unavailable */ }
  };

  useEffect(() => {
    // Compared before it is set: this fires on every scroll frame, and a
    // setState per frame is a render scheduled per frame even when it bails.
    const onScroll = () => {
      const next = window.scrollY > 80;
      if (next === scrolledRef.current) return;
      scrolledRef.current = next;
      setScrolled(next);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  /* The cup answers every add: a bump, and the number added floats off it.
     Keyed so two adds in a row replay the animation instead of merging. */
  const prevCount = useRef<number | null>(null);
  const [bump, setBump] = useState<{ key: number; delta: number } | null>(null);
  useEffect(() => {
    const before = prevCount.current;
    prevCount.current = count;
    if (before === null || count <= before) return;
    setBump({ key: Date.now(), delta: count - before });
    const t = setTimeout(() => setBump(null), 900);
    return () => clearTimeout(t);
  }, [count]);

  return (
    <header
      className="header"
      data-scrolled={scrolled || undefined}
      data-over-hero={pathname === '/' || undefined}
    >
      {/* Announcement bar — dismissible, never required. No role="banner":
          the <header> above is already the document banner and ARIA forbids
          nesting one inside another. */}
      {!announceDismissed && (
        <div className="announce-bar">
          <div className="announce-bar__inner">
            <span className="announce-bar__dot" aria-hidden="true" />
            <span className="announce-bar__text">
              Free delivery on orders over {formatMoneyShort(FREE_DELIVERY_THRESHOLD)}&nbsp;&nbsp;·&nbsp;&nbsp;Burnt Honey Mocha is back, October–February&nbsp;&nbsp;·&nbsp;&nbsp;12 rooms across 6 cities
            </span>
            <button className="announce-bar__close" onClick={dismissAnnounce} aria-label="Dismiss announcement">
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            </button>
          </div>
        </div>
      )}
      <div className="header__inner">
        <Link href="/" className="header__brand" aria-label="AURA ROAST — home">
          <Logo size={30} animate />
        </Link>

        <nav className="header__nav" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              className="header__link"
              aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header__actions">
          <AccountLink className="btn btn--ghost btn--sm header__account" />
          <button
            className="cart-button"
            onClick={open}
            aria-label={`Open cart, ${count} items`}
            data-bump={bump ? bump.key % 2 : undefined}
          >
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
              <path
                d="M4 7h16l-1.4 11.2a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8L4 7Zm4 0V5.5a4 4 0 0 1 8 0V7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span>Cart</span>
            {count > 0 ? (
              <span key={count} className="cart-button__count">
                {count}
              </span>
            ) : null}
            {bump ? (
              <span key={bump.key} className="cart-button__plus mono" aria-hidden="true">
                +{bump.delta}
              </span>
            ) : null}
          </button>
          <button
            className="header__burger"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Menu"
          >
            <span data-open={menuOpen || undefined} />
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav className="header__mobile" aria-label="Primary mobile">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="header__mobile-link"
              aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
          <AccountLink className="header__mobile-link" mobile />
        </nav>
      ) : null}
    </header>
  );
}
