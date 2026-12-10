'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Reveal } from '@/components/motion/Reveal';
import { Magnetic } from '@/components/motion/Magnetic';

/** Routes where "order now" would be noise: the guest is already mid-task. */
const QUIET = ['/checkout', '/login', '/admin', '/track/'];

/**
 * The footer's invitation. It steps aside on pages where the guest is
 * already ordering, signing in or following an order.
 */
export function FooterCta() {
  const pathname = usePathname();
  if (QUIET.some((p) => pathname.startsWith(p))) return null;
  return (
    <Reveal variant="rise" className="footer-cta">
      <div className="stack-sm">
        <p className="eyebrow">Open today across six cities</p>
        <h2 className="footer-cta__title">Your next cup is twelve minutes away.</h2>
      </div>
      <div className="footer-cta__actions">
        <Magnetic>
          <Link href="/menu" className="btn btn--primary btn--lg">
            Order now
          </Link>
        </Magnetic>
        <Link href="/reservations" className="btn btn--light btn--lg">
          Reserve a table
        </Link>
      </div>
    </Reveal>
  );
}
