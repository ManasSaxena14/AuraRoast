'use client';
/**
 * /reservations (Blueprint §9.2, §14.6).
 *
 * The slot grid re-staggers on date change and the summary card is sticky.
 * The interesting part is not the motion though — it is that a full slot is
 * disabled WITH THE REASON SHOWN INLINE (Part 15), and that the booking itself
 * goes through one atomic statement, so two guests racing for the last seat
 * cannot both win. The 409 you may see here is that guard doing its job.
 */
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { SessionContext } from 'next-auth/react';
import { loginHref, useAuthGate } from '@/components/auth/useAuthGate';
import { formatMoney } from '@/domain/money';
import { MAX_PARTY_SIZE, bookableDates, dateKeyToUtc } from '@/domain/slots';
import { Reveal } from '@/components/motion/Reveal';
import { Halo } from '@/components/motion/Halo';
import { Button } from '@/components/ui/Button';
import { Field, SelectField, TextareaField } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/bits';
import { toast } from '@/components/toast/ToastProvider';
import { storesByCity } from '@/data/stores';
import type { Reservation, Store } from '@/domain/types';
import { Icon } from '@/components/ui/Icon';

interface SlotView {
  id: string;
  time: string;
  capacity: number;
  remaining: number;
  state: 'available' | 'tight' | 'full' | 'past';
  eventTitle?: string;
  eventPrice?: number;
}

interface EventView {
  id: string;
  date: string;
  time: string;
  title: string;
  price: number;
  capacity: number;
  remaining: number;
  state: SlotView['state'];
  store: Store | null;
}

export function Reserve({ stores }: { stores: Store[] }) {
  const [tab, setTab] = useState<'table' | 'event'>('table');
  const cityGroups = useMemo(() => storesByCity(stores), [stores]);
  const [storeId, setStoreId] = useState(stores[0]?.id ?? '');
  /**
   * The strip is built from local-timezone date keys, so it cannot be computed
   * during SSR: a UTC server and an IST guest disagree about which day is
   * today, which is a hydration mismatch AND a slot grid loading a different
   * day than the one the HTML highlighted. Built after mount instead, with the
   * same skeleton treatment the slot grid already uses.
   */
  const [dates, setDates] = useState<string[] | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotView[] | null>(null);
  const [events, setEvents] = useState<EventView[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [partySize, setPartySize] = useState(2);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  /* Booking needs an account; browsing the grid never does. */
  const gate = useAuthGate();

  /* Signed in: name and email go in once, and stay editable. */
  const session = useContext(SessionContext);
  const prefilled = useRef(false);
  useEffect(() => {
    const user = session?.status === 'authenticated' ? session.data?.user : null;
    if (!user || prefilled.current) return;
    prefilled.current = true;
    if (user.name) setName((v) => v || user.name || '');
    if (user.email) setEmail((v) => v || user.email || '');
  }, [session]);

  useEffect(() => {
    // The shop's (IST) calendar, whatever zone this phone is set to — the
    // server generates slots on the same one.
    const next = bookableDates(new Date(), 14);
    setDates(next);
    setDate(next[0]);
  }, []);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setSlots(null);
    setSelected(null);
    setLoadFailed(false);
    (async () => {
      try {
        const res = await fetch(
          `/api/reservations/availability?storeId=${encodeURIComponent(storeId)}&date=${date}`,
        );
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        if (!cancelled) setSlots(data.slots ?? []);
      } catch {
        // A grid that stays a skeleton forever reads as "still loading".
        if (!cancelled) {
          setSlots([]);
          setLoadFailed(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storeId, date, reloadKey]);

  useEffect(() => {
    if (tab !== 'event' || events) return;
    (async () => {
      try {
        const res = await fetch('/api/reservations/availability?type=event');
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        setEvents(data.events ?? []);
      } catch {
        setEvents([]);
        setLoadFailed(true);
      }
    })();
  }, [tab, events]);

  const submit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selected) return;
      setBusy(true);
      setError(null);
      try {
        const res = await fetch('/api/reservations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slotId: selected,
            guestName: name,
            guestEmail: email,
            guestPhone: phone,
            partySize,
            notes,
          }),
        });
        const data = await res.json();
        if (res.status === 401) {
          window.location.href = loginHref('/reservations');
          return;
        }
        if (!res.ok) {
          // 409 here is the atomic capacity check refusing to overbook (§9.2).
          setError(data.error ?? 'That did not go through.');
          toast(data.error ?? 'That slot just went.', 'error');
          // Re-read availability so the list tells the truth immediately.
          setSelected(null);
          if (tab === 'event') setEvents(null);
          else setReloadKey((k) => k + 1);
          return;
        }
        setConfirmed(data.reservation);
      } catch {
        // A dropped connection must not look like a silent success (Part 15).
        setError('The connection dropped — nothing was booked. Try again.');
        toast('The connection dropped.', 'error');
      } finally {
        setBusy(false);
      }
    },
    [selected, name, email, phone, partySize, notes, tab],
  );

  if (confirmed) {
    const isEvent = confirmed.slot?.type === 'event';
    const day = confirmed.slot
      ? dateKeyToUtc(confirmed.slot.slotDate).toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          timeZone: 'UTC',
        })
      : '';
    return (
      <div className="stack" style={{ alignItems: 'center', textAlign: 'center', paddingBlock: 'var(--space-9)' }}>
        <Halo size={140} stroke={2} progress={1} label="Reservation confirmed" />
        <h2>{isEvent ? 'Your place is held.' : 'Table held.'}</h2>
        <p className="lede" style={{ marginInline: 'auto' }}>
          {confirmed.guestName}, {confirmed.partySize} {confirmed.partySize === 1 ? 'person' : 'people'} —{' '}
          {isEvent && confirmed.slot?.eventTitle ? `${confirmed.slot.eventTitle}, ` : ''}
          {day} at {confirmed.slot?.slotTime}, {confirmed.store?.name}.
        </p>
        <p className="mono" style={{ fontSize: 'var(--text-xl)', color: 'var(--ink)', fontWeight: 600 }}>
          {confirmed.reference}
        </p>
        <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
          Keep the reference. It is the only thing we need to find you.
        </p>
        <Button variant="outline" onClick={() => { setConfirmed(null); setSelected(null); }}>
          Book another
        </Button>
      </div>
    );
  }

  return (
    <div className="reserve-layout">
      <div className="stack">
        <div className="tabs" role="tablist">
          <button
            role="tab"
            className="tab"
            aria-selected={tab === 'table'}
            onClick={() => setTab('table')}
          >
            Tables
          </button>
          <button
            role="tab"
            className="tab"
            aria-selected={tab === 'event'}
            onClick={() => setTab('event')}
          >
            Cuppings &amp; classes
          </button>
        </div>

        {tab === 'table' ? (
          <>
            <SelectField
              label="Room"
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              hint={stores.find((s) => s.id === storeId)?.blurb}
            >
              {cityGroups.map((g) => (
                <optgroup key={g.slug} label={g.name}>
                  {g.stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </SelectField>

            <div className="stack-sm">
              <span className="field__label">Date</span>
              <div className="date-scroller">
                {dates === null
                  ? Array.from({ length: 14 }).map((_, i) => (
                      <div
                        key={i}
                        className="skeleton"
                        style={{ flex: 'none', minWidth: 70, height: 74 }}
                      />
                    ))
                  : dates.map((d) => {
                      const dd = dateKeyToUtc(d);
                      return (
                        <button
                          key={d}
                          className="date-pill"
                          // data-selected paints it; aria-pressed is what a
                          // screen reader actually hears (§14.6).
                          aria-pressed={d === date}
                          data-selected={d === date || undefined}
                          onClick={() => setDate(d)}
                        >
                          <small>{dd.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })}</small>
                          {dd.getUTCDate()}
                          <small>{dd.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}</small>
                        </button>
                      );
                    })}
              </div>
            </div>

            <div className="stack-sm">
              <span className="field__label">Time · 30-minute slots</span>
              {slots === null ? (
                <div className="slot-grid">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <div key={i} className="skeleton" style={{ height: 56 }} />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                loadFailed ? (
                  <div className="stack-sm" style={{ alignItems: 'flex-start' }}>
                    <p className="field__error">
                      <Icon name="alert" size={14} />
                      The slots did not load. Nothing is wrong with your booking.
                    </p>
                    <Button size="sm" onClick={() => setReloadKey((k) => k + 1)}>
                      Try again
                    </Button>
                  </div>
                ) : (
                  <EmptyState title="Nothing that day." body="Try another date, or another room." />
                )
              ) : (
                <Reveal key={`${storeId}-${date}`} variant="stagger" stagger={0.012} className="slot-grid">
                  {slots.map((s) => (
                    <button
                      key={s.id}
                      className="slot"
                      aria-pressed={selected === s.id}
                      data-selected={selected === s.id || undefined}
                      disabled={s.state === 'full' || s.state === 'past'}
                      onClick={() => setSelected(s.id)}
                    >
                      {s.time}
                      {/* Disabled WITH the reason shown, not just greyed out. */}
                      <small>
                        {s.state === 'full'
                          ? 'Full'
                          : s.state === 'past'
                            ? 'Gone'
                            : s.state === 'tight'
                              ? `${s.remaining} left`
                              : `${s.remaining} seats`}
                      </small>
                    </button>
                  ))}
                </Reveal>
              )}
            </div>
          </>
        ) : (
          <div className="stack">
            {events === null ? (
              <div className="stack">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 96 }} />
                ))}
              </div>
            ) : events.length === 0 ? (
              <EmptyState title="Nothing scheduled." body="Cuppings run Saturdays, brew classes Wednesdays. Check back." />
            ) : (
              <Reveal variant="stagger" stagger={0.05} className="stack">
                {events.map((ev) => (
                  <button
                    key={ev.id}
                    className="store-row"
                    aria-pressed={selected === ev.id}
                    data-active={selected === ev.id || undefined}
                    disabled={ev.state === 'full' || ev.state === 'past'}
                    onClick={() => setSelected(ev.id)}
                    style={{ textAlign: 'left' }}
                  >
                    <div className="row-between">
                      <h3 style={{ fontSize: 'var(--text-base)' }}>{ev.title}</h3>
                      <span className="mono" style={{ color: 'var(--accent)' }}>
                        {formatMoney(ev.price)}
                      </span>
                    </div>
                    <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
                      {dateKeyToUtc(ev.date).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        timeZone: 'UTC',
                      })}{' '}
                      at {ev.time} · {ev.store?.name}
                    </p>
                    <p className="mono muted" style={{ fontSize: 12 }}>
                      {ev.state === 'full' ? 'Full' : `${ev.remaining} of ${ev.capacity} places left`}
                    </p>
                  </button>
                ))}
              </Reveal>
            )}
          </div>
        )}
      </div>

      <form className="card reserve-summary stack" onSubmit={submit}>
        <div className="row-between">
          <p className="eyebrow" style={{ marginBottom: 0 }}>
            Your booking
          </p>
          <Halo size={40} stroke={1.6} progress={selected ? 1 : 0.25} animateOnMount={false} />
        </div>

        <SelectField
          label={tab === 'event' ? 'Places' : 'Party size'}
          value={partySize}
          onChange={(e) => setPartySize(Number(e.target.value))}
        >
          {Array.from({ length: MAX_PARTY_SIZE }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'person' : 'people'}
            </option>
          ))}
        </SelectField>

        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Field label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} hint="Optional" />
        <TextareaField
          label="Anything we should know"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          hint="Allergies, a birthday, a laptop and three hours"
        />

        {error ? (
          <p className="field__error">
            <Icon name="alert" size={14} />
            {error}
          </p>
        ) : null}

        {gate === 'out' ? (
          <div className="auth-gate">
            <Link href={loginHref('/reservations')} className="btn btn--primary btn--block">
              {selected ? 'Sign in to hold this table' : 'Sign in to book'}
            </Link>
            <p className="muted" style={{ fontSize: 'var(--text-xs)', textAlign: 'center' }}>
              Bookings live on your account — so you can see, change or cancel them anywhere.{' '}
              <Link href={loginHref('/reservations', 'signup')} className="link-inline">
                New here? Create an account
              </Link>
            </p>
          </div>
        ) : (
          <Button type="submit" variant="primary" block loading={busy} disabled={!selected || gate === 'loading'}>
            {selected ? 'Hold the table' : 'Pick a time first'}
          </Button>
        )}
        <p className="muted" style={{ fontSize: 12 }}>
          Capacity is checked in a single atomic statement, so a slot cannot be double-booked. If
          someone beats you to the last seat you will be told immediately, not after.
        </p>
      </form>
    </div>
  );
}
