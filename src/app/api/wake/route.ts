import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/repositories/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * `POST /api/wake` — start the backend the moment someone opens the site.
 *
 * Nothing here runs on a schedule and nothing keeps the backend alive. The
 * page fires this once as it starts loading (see the inline script in the
 * root layout); the request itself boots a serverless function and, with
 * Postgres configured, a trivial `select 1` resumes a suspended Neon compute.
 * By the time the visitor taps their first button, both are already awake.
 *
 * It reads and writes no data, and it never fails the page: any error is
 * reported as `awake: false` with a 200, because the visitor never sees it.
 */
async function wake() {
  const started = Date.now();
  let database: 'awake' | 'none' | 'error' = 'none';
  try {
    const db = await getDb();
    if (db) {
      await db.execute(sql`select 1`);
      database = 'awake';
    }
  } catch (err) {
    database = 'error';
    console.error('wake_failed', err);
  }
  return NextResponse.json(
    { awake: database !== 'error', database, ms: Date.now() - started },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export const POST = wake;
export const GET = wake;
