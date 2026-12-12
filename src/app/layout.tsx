import type { Metadata, Viewport } from 'next';
import { SITE } from '@/config/site';
import { fontClass } from './fonts';
import './globals.css';
import { AppProviders } from './providers';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BackToTop } from '@/components/layout/BackToTop';
import { PageTransition } from '@/components/motion/PageTransition';
import { PageIntro } from '@/components/motion/PageIntro';
import { features } from '@/config/env';
import { listDrinks, listModifiers } from '@/repositories';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: {
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    images: ['/img/og.webp'],
    type: 'website',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
};

/**
 * Every prerendered page re-renders in the background at most every five
 * minutes, so a price or a sold-out flag changed in the database reaches the
 * menu, the home page and the cart's pricing without a redeploy.
 */
export const revalidate = 300;

export const viewport: Viewport = {
  themeColor: '#0F1D17',
  colorScheme: 'dark',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [drinks, modifiers] = await Promise.all([listDrinks(), listModifiers()]);

  /**
   * `suppressHydrationWarning` sits on <html> and nowhere else.
   *
   * Extensions write their own attributes onto <html> before React loads — a
   * password manager, a theme switcher, the `crxemulator` / `crxemulator-bridged`
   * pair a Chrome extension adds — and React then reports a mismatch against
   * server HTML that could never have contained them. It is the one element in
   * the document the page does not fully own.
   *
   * React suppresses this exactly ONE level deep: attributes on <html> itself.
   * A genuine mismatch anywhere inside the tree is still reported, so this
   * silences the extension noise without hiding our own bugs.
   */
  return (
    <html lang="en-IN" className={fontClass} suppressHydrationWarning>
      <body>
        {/* Wake the backend the instant the page opens — before any app
            JavaScript has downloaded — so a sleeping serverless function and
            database are already starting while the visitor reads. Once per
            tab every four minutes at most; it never blocks or fails the page.
            Nothing keeps the backend alive when no one is visiting. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var k='aura:wake',n=Date.now(),w=window.__auraWake={at:+sessionStorage.getItem(k)||0};if(n-w.at>24e4){sessionStorage.setItem(k,n);w.p=fetch('/api/wake',{method:'POST',keepalive:true,priority:'high'}).then(function(r){return r.ok?r.json():{}}).then(function(d){return d.awake===true}).catch(function(){return false})}}catch(e){}",
          }}
        />
        {/* Genuinely necessary here: the header plus a pinned hero is a lot to
            tab past (§17.3). First focusable element on every page. */}
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="grain" aria-hidden="true" />

        <AppProviders drinks={drinks} modifiers={modifiers} authEnabled={features.googleAuth}>
          {/* Header, cart drawer and Barista live OUTSIDE <PageTransition> —
              they persist across navigation and are never snapshotted (§13.3). */}
          <Header />
          <PageIntro />
          <main id="main">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <BackToTop />
        </AppProviders>
      </body>
    </html>
  );
}
