'use client';
import { useEffect } from 'react';
import Link from 'next/link';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('route_error', error);
  }, [error]);

  return (
    <div className="shell status-page">
      <p className="status-page__code" aria-hidden="true">
        500
      </p>
      <div className="status-page__body">
        <h1>That did not pour.</h1>
        <p className="lede">
          Something failed on our side. Nothing was charged and nothing was lost — try it again.
        </p>
        {error.digest ? (
          <p className="muted" style={{ fontSize: 'var(--text-xs)' }}>
            Reference <span className="mono">{error.digest}</span>
          </p>
        ) : null}
        <div className="row wrap">
          <button className="btn btn--primary" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="btn btn--outline">
            Back to the start
          </Link>
        </div>
      </div>
    </div>
  );
}
