/**
 * AURA ROAST — the Seed.
 *
 * A coffee cherry seen whole: one solid disc, split by a single leaf-shaped
 * seam running from the lower left to the upper right. It is the fruit and the
 * leaf of the Leaf & Cherry identity in one shape, and it is the bean inside
 * the cherry — the seed every cup starts from.
 *
 * Construction (64 × 64 box):
 *   – disc: centre (32, 32), radius 27 — 5 units of air on every side so the
 *     mark sits optically level with a cap height when locked up with type;
 *   – seam: a vesica between (18, 46) and (46, 18), drawn with two quadratic
 *     curves whose control points sit 5√2 off the diagonal. The seam never
 *     touches the edge: a closed disc stays a single, stamp-like silhouette
 *     down to a 16px favicon.
 * The disc and the seam are one compound path with an even-odd fill, so the
 * seam is a true hole: it shows whatever sits behind the mark, on any colour,
 * photograph or paper, with no ids and no masks.
 */

export const SEED_DISC = 'M5 32a27 27 0 1 0 54 0a27 27 0 1 0-54 0Z';
export const SEED_SEAM = 'M18 46Q26 26 46 18Q38 38 18 46Z';
export const SEED_PATH = `${SEED_DISC}${SEED_SEAM}`;

export interface LogoProps {
  size?: number;
  /** Kept for API compatibility; the Seed has no glow layer to drop. */
  flat?: boolean;
  /** Plays the mark's one entrance: the cherry turns in and settles. Off by
      default — a logo that re-animates on every navigation reads as a spinner. */
  animate?: boolean;
  title?: string;
  className?: string;
}

export function LogoMark({
  size = 40,
  animate = false,
  title = 'Aura Roast',
  className,
}: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`logo-mark${animate ? ' logo-mark--enter' : ''}${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={title}
    >
      <path className="logo-mark__seed" d={SEED_PATH} fillRule="evenodd" fill="var(--logo-fill, #c63d2f)" />
    </svg>
  );
}

/** The wordmark: set in capitals, widely tracked, so it stays quiet beside the
    display serif and the Seed carries the recognition. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`logo__word${className ? ` ${className}` : ''}`} aria-hidden="true">
      Aura Roast
    </span>
  );
}

export function Logo({
  size = 34,
  layout = 'horizontal',
  tagline = false,
  animate = false,
  className,
}: LogoProps & {
  layout?: 'horizontal' | 'stacked' | 'mark';
  tagline?: boolean;
}) {
  if (layout === 'mark') return <LogoMark size={size} animate={animate} className={className} />;

  return (
    <span className={`logo logo--${layout}${className ? ` ${className}` : ''}`}>
      <LogoMark size={size} animate={animate} />
      <span className="logo__type">
        <Wordmark />
        {tagline ? <span className="logo__tag">Atmospheric craft, pure origin</span> : null}
      </span>
    </span>
  );
}
