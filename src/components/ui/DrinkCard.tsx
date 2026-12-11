'use client';
/**
 * The shared-element SOURCE for the `/menu → /menu/[id]` morph (§13.4).
 *
 * §13.6 rule 4: cap the number of `view-transition-name`s. The browser
 * snapshots every named element, so a grid of 30 simultaneously-named cards is
 * a jank source. The card only DECLARES its candidate name in `--vt-name`;
 * `<ViewTransitions>` promotes exactly the tapped one by setting
 * `data-vt-active` before the snapshot, and clears it when the morph finishes.
 */
import Image from '@/components/ui/SmartImage';
import Link from 'next/link';
import { formatMoneyShort } from '@/domain/money';
import { Badge } from './bits';
import type { Drink } from '@/domain/types';

/** What a menu row needs to say about where a drink grew. */
export interface OriginLabel {
  name: string;
  altitudeM: number;
}

const ROAST_LABEL: Record<string, string> = {
  light: 'Light roast',
  medium: 'Medium roast',
  medium_dark: 'Medium-dark roast',
  dark: 'Dark roast',
};

export function DrinkCard({
  drink,
  priority = false,
  headingLevel: Heading = 'h3',
}: {
  drink: Drink;
  priority?: boolean;
  // The rail on `/` sits under a section h2, the `/menu` grid directly under
  // the page h1 — the grid's owner picks the level so the outline never skips.
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <Link
      href={`/menu/${drink.slug}`}
      prefetch
      id={`card-${drink.slug}`}
      className="drink-card"
      data-soldout={!drink.isAvailable || undefined}
      style={{ '--vt-name': `drink-${drink.slug}` } as React.CSSProperties}
    >
      <div className="drink-card__media">
        {drink.isSeasonal ? (
          <span className="drink-card__flag badge badge--seasonal">Seasonal</span>
        ) : null}
        {!drink.isAvailable ? (
          <span className="drink-card__flag badge badge--muted">Sold out</span>
        ) : null}
        <Image
          src={drink.imageUrl}
          alt=""
          width={800}
          height={600}
          priority={priority}
          sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 30vw"
        />
      </div>
      <div className="drink-card__body">
        <div className="row-between" style={{ alignItems: 'baseline' }}>
          <Heading className="drink-card__title">{drink.name}</Heading>
          <span className="drink-card__price">{formatMoneyShort(drink.basePrice)}</span>
        </div>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-soft)' }}>{drink.description}</p>
        <div className="drink-card__notes">
          {drink.tastingNotes.slice(0, 3).map((n) => (
            <span key={n} className="drink-card__note">
              {n}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

/**
 * The menu's row: the cup, the name set large, where it grew, the price.
 * Same link, same shared-element name as the card, so the morph into the
 * drink page still runs from whichever one was tapped.
 */
export function DrinkRow({
  drink,
  origin,
  priority = false,
}: {
  drink: Drink;
  origin?: OriginLabel;
  priority?: boolean;
}) {
  const roast = drink.roast ? ROAST_LABEL[drink.roast] : null;
  const where = origin ? `${origin.name.split(',')[0]} · ${origin.altitudeM.toLocaleString('en-IN')} m` : null;
  return (
    <Link
      href={`/menu/${drink.slug}`}
      prefetch
      id={`card-${drink.slug}`}
      className="drink-row drink-card--row"
      data-soldout={!drink.isAvailable || undefined}
      style={{ '--vt-name': `drink-${drink.slug}` } as React.CSSProperties}
    >
      <div className="drink-row__media drink-card__media">
        <Image src={drink.imageUrl} alt="" width={400} height={320} priority={priority} sizes="132px" />
      </div>
      <div className="drink-row__main">
        <h2 className="drink-row__title">{drink.name}</h2>
        <p className="drink-row__desc">{drink.description}</p>
        <p className="drink-row__meta drink-row__meta--inline">
          {where ? <span>{where}</span> : null}
          <span>{drink.tastingNotes.slice(0, 3).join(', ')}</span>
        </p>
        <div className="row wrap" style={{ gap: 6 }}>
          {!drink.isAvailable ? <Badge tone="muted">Sold out today</Badge> : null}
          {drink.isSeasonal ? <Badge tone="seasonal">Seasonal</Badge> : null}
        </div>
      </div>
      <p className="drink-row__meta drink-row__meta--col">
        {where ? <span style={{ color: 'var(--ink-soft)' }}>{where}</span> : null}
        {roast ? <span>{roast}</span> : null}
        <span>{drink.tastingNotes.slice(0, 3).join(', ')}</span>
      </p>
      <div className="drink-row__side">
        <span className="drink-row__price">{formatMoneyShort(drink.basePrice)}</span>
        <span className="drink-row__go" aria-hidden="true">
          {drink.isAvailable ? 'Build it' : 'Read more'}
        </span>
      </div>
    </Link>
  );
}

export function DrinkRowSkeleton() {
  return (
    <div className="drink-row" aria-hidden="true">
      <div className="drink-row__media skeleton" />
      <div className="drink-row__main">
        <div className="skeleton" style={{ height: 28, width: '45%' }} />
        <div className="skeleton" style={{ height: 14, width: '70%' }} />
      </div>
    </div>
  );
}

export function DrinkCardSkeleton() {
  return (
    <div className="drink-card" aria-hidden="true">
      <div className="drink-card__media skeleton" />
      <div className="drink-card__body">
        <div className="skeleton" style={{ height: 22, width: '60%' }} />
        <div className="skeleton" style={{ height: 14, width: '90%' }} />
        <div className="skeleton" style={{ height: 14, width: '40%' }} />
      </div>
    </div>
  );
}

export function DrinkBadges({ drink }: { drink: Drink }) {
  return (
    <div className="row wrap" style={{ gap: 'var(--space-2)' }}>
      {drink.roast ? <Badge tone="aura">{drink.roast.replace('_', ' ')}</Badge> : null}
      {drink.isIced ? <Badge tone="muted">Iced</Badge> : null}
      {drink.allergens.length === 0 ? <Badge tone="origin">Dairy-free</Badge> : null}
      {drink.isSeasonal ? <Badge tone="seasonal">Seasonal</Badge> : null}
    </div>
  );
}
