'use client';
import { useEffect } from 'react';
import { toast } from '@/components/toast/ToastProvider';

/**
 * Tells the visitor when the backend is still starting — and only then.
 *
 * The inline script in the root layout pings `/api/wake` as the page opens
 * and leaves its promise on `window.__auraWake`. Nothing keeps the backend
 * alive, so a visitor who acts quickly (signs in, books, orders, asks the
 * Barista) can get there before it has finished waking. In that window, and
 * only in that window:
 *
 *   1. their request goes ahead as normal — nothing is blocked or queued;
 *   2. if the backend has not answered within a beat, one note says it is
 *      starting up;
 *   3. when it is up, a second note says so.
 *
 * When the backend is already awake, no message ever appears. A request the
 * page makes on its own (no click or key press just before it) never shows a
 * message either. After a long idle the backend may sleep again, so the next
 * action — or the tab coming back into view — wakes it the same way.
 */

interface WakeState {
  /** When the backend last answered (ms since epoch). */
  at: number;
  /** The wake request in flight, if any. Resolves true when it is up. */
  p?: Promise<boolean>;
}

declare global {
  interface Window {
    __auraWake?: WakeState;
    __auraFetchPatched?: boolean;
  }
}

/** Backend sleeps after ~5 minutes idle; treat 4 as "may be asleep". */
const STALE_MS = 4 * 60_000;
/** A warm backend answers well inside this; only a cold one outlasts it. */
const GRACE_MS = 450;
/** A request this soon after a click or key press is the visitor's doing. */
const INTENT_MS = 2_000;

const STARTING = 'Waking up our kitchen. Your first request may take a few seconds.';
const READY = 'We are up and running. You are all set.';

function requestInfo(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(
    typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
    window.location.href,
  );
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  return { url, headers };
}

/** API routes and server actions need the backend; static assets and pages do not. */
function needsBackend(input: RequestInfo | URL, init?: RequestInit): boolean {
  try {
    const { url, headers } = requestInfo(input, init);
    if (url.origin !== window.location.origin) return false;
    if (url.pathname === '/api/wake') return false;
    return url.pathname.startsWith('/api/') || headers.has('next-action');
  } catch {
    return false;
  }
}

export function BackendWake() {
  useEffect(() => {
    if (window.__auraFetchPatched) return;
    window.__auraFetchPatched = true;

    const state: WakeState = (window.__auraWake ??= { at: 0 });
    const nativeFetch = window.fetch.bind(window);
    let lastIntent = -Infinity;
    let announced = false;

    const markIntent = () => {
      lastIntent = performance.now();
    };
    window.addEventListener('pointerdown', markIntent, { capture: true, passive: true });
    window.addEventListener('keydown', markIntent, { capture: true, passive: true });

    /** Settles the in-flight wake once, whoever started it. */
    const track = (p: Promise<boolean>) => {
      state.p = p;
      p.then((up) => {
        if (state.p !== p) return;
        state.p = undefined;
        if (up) state.at = Date.now();
        if (announced) {
          announced = false;
          // On failure say nothing more: the request itself reports its error.
          if (up) toast(READY, 'success');
        }
      });
    };

    const wake = () =>
      track(
        nativeFetch('/api/wake', { method: 'POST', keepalive: true, cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : { awake: false }))
          .then((d: { awake?: boolean }) => d.awake === true)
          .catch(() => false),
      );

    // Adopt the ping the inline script already sent.
    if (state.p) track(state.p);

    const mayBeAsleep = () => !state.p && Date.now() - state.at > STALE_MS;

    const noticeIfSlow = () => {
      if (mayBeAsleep()) wake();
      const p = state.p;
      if (!p || announced) return;
      setTimeout(() => {
        if (state.p === p && !announced) {
          announced = true;
          toast(STARTING);
        }
      }, GRACE_MS);
    };

    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const backend = needsBackend(input, init);
      if (backend && performance.now() - lastIntent < INTENT_MS) noticeIfSlow();
      const res = nativeFetch(input, init);
      if (backend) {
        res.then(
          (r) => {
            if (r.status < 500) state.at = Date.now();
          },
          () => {},
        );
      }
      return res;
    };

    // Coming back to a tab left idle: wake quietly, before they need it.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && mayBeAsleep()) wake();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.fetch = nativeFetch;
      window.__auraFetchPatched = false;
      window.removeEventListener('pointerdown', markIntent, { capture: true });
      window.removeEventListener('keydown', markIntent, { capture: true });
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return null;
}
