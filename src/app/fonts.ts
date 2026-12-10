import { Gloock, Hanken_Grotesk } from 'next/font/google';

/**
 * Two faces, two jobs.
 *
 * Gloock — a sharp, high-contrast display serif set large: names of drinks,
 * farms and page titles. It only exists in one weight, so hierarchy comes
 * from size, never from bolding it.
 *
 * Hanken Grotesk — everything you read or operate: body, labels, prices,
 * controls. Figures use tabular-nums wherever they line up (`.mono`), so
 * no third, monospace face is needed.
 */
export const display = Gloock({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--font-display',
});

export const body = Hanken_Grotesk({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-body',
});

export const fontClass = `${display.variable} ${body.variable}`;
