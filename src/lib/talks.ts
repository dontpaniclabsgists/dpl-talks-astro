import { getCollection, getEntries, getEntry } from 'astro:content';

const TZ = 'America/Chicago';

/** Turn "2026-11-19T10:00" (Central time) into a real ISO timestamp with offset. */
export function centralToIso(local: string): string {
  const [d, t] = local.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm] = t.split(':').map(Number);
  // Guess UTC, then correct by the Central offset on that date (handles DST).
  const guess = Date.UTC(y, m - 1, day, hh, mm);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(guess));
  const get = (k: string) => Number(parts.find((p) => p.type === k)!.value);
  const asCentral = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  const offsetMin = (asCentral - guess) / 60000; // -300 or -360
  return new Date(guess - offsetMin * 60000).toISOString();
}

export function formatDate(iso: string): string {
  const dt = new Date(iso);
  const date = dt.toLocaleDateString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', year: 'numeric' });
  const time = dt.toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  return `${date} at ${time}`;
}

export const stripHtml = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Every talk with its speakers and event joined in, newest first. */
export async function getTalks() {
  const talks = await getCollection('talks');
  const full = await Promise.all(
    talks.map(async (t) => {
      const speakers = (await getEntries(t.data.speakers)).map((s) => ({ id: s.id, ...s.data }));
      const ev = await getEntry(t.data.event);
      const iso = centralToIso(t.data.start);
      return {
        id: t.id,
        ...t.data,
        iso,
        year: t.data.start.slice(0, 4),
        displayDate: formatDate(iso),
        speakers,
        event: { id: ev!.id, ...ev!.data },
        plainText: stripHtml(t.data.description),
      };
    }),
  );
  return full.sort((a, b) => b.iso.localeCompare(a.iso));
}

export type Talk = Awaited<ReturnType<typeof getTalks>>[number];

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
