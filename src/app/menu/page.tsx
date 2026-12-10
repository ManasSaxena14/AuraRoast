import { Suspense } from 'react';
import type { Metadata } from 'next';
import { listDrinks, listOrigins } from '@/repositories';
import { Reveal } from '@/components/motion/Reveal';
import { MenuBrowser } from '@/components/menu/MenuBrowser';
import { DrinkRowSkeleton, type OriginLabel } from '@/components/ui/DrinkCard';

export const metadata: Metadata = {
  title: 'Menu',
  description: 'Sixteen ways to drink five origins. Every one names where it came from.',
};

export default async function MenuPage() {
  const [drinks, originList] = await Promise.all([listDrinks(), listOrigins()]);
  const origins: Record<string, OriginLabel> = Object.fromEntries(
    originList.map((o) => [o.id, { name: o.name, altitudeM: o.altitudeM }]),
  );

  return (
    <div className="shell">
      <header className="page-head">
        <Reveal variant="fade">
          <p className="eyebrow">On the bar today</p>
        </Reveal>
        <h1>Sixteen ways to drink five hillsides.</h1>
        <Reveal variant="rise" delay={0.06}>
          <p className="lede">
            Espresso, filter, milk, cold, and whole bean. Prices are what you pay — tax is shown
            separately at checkout and nothing is added afterwards.
          </p>
        </Reveal>
      </header>

      <Suspense
        fallback={
          <div className="drink-list">
            {Array.from({ length: 6 }).map((_, i) => (
              <DrinkRowSkeleton key={i} />
            ))}
          </div>
        }
      >
        <MenuBrowser drinks={drinks} origins={origins} />
      </Suspense>
      <div style={{ height: 'var(--space-10)' }} />
    </div>
  );
}
