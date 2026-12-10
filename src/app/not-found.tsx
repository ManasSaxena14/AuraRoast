import Link from 'next/link';

const ELSEWHERE = [
  { href: '/menu', label: 'The menu', detail: 'Sixteen drinks, five farms' },
  { href: '/origins', label: 'Origins', detail: 'Where every bean grew' },
  { href: '/locations', label: 'Locations', detail: 'Twelve rooms, six cities' },
  { href: '/track', label: 'Track an order', detail: 'By order number or email' },
] as const;

export default function NotFound() {
  return (
    <div className="shell status-page">
      <p className="status-page__code" aria-hidden="true">
        404
      </p>
      <div className="status-page__body">
        <h1>Nothing poured here.</h1>
        <p className="lede">
          That page does not exist — or it did and we took it off the board. One of these is
          probably what you were after.
        </p>
        <ul className="status-page__links">
          {ELSEWHERE.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="status-page__link">
                <span>{l.label}</span>
                <span className="muted">{l.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="row wrap">
          <Link href="/" className="btn btn--light">
            Back to the start
          </Link>
        </div>
      </div>
    </div>
  );
}
