'use client';
import { Marquee } from '@/components/motion/Marquee';

const WORDS = ['Single origin', 'Roasted Tuesday', 'Named farms', 'Roast date, not best-before'];

/** One quiet band of facts. It leans with the scroll direction, so it
    still reads as part of the page rather than a banner. */
export function BrandMarquee() {
  return (
    <div className="brand-marquee">
      <Marquee speed={36}>
        {WORDS.map((w) => (
          <span className="marquee__item" key={w}>
            {w}
            <i className="marquee__dot" />
          </span>
        ))}
      </Marquee>
    </div>
  );
}
