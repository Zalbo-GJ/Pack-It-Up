import { addDays, toDayString } from './dates';
import type { Trip } from './types';

export type CalendarEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  location?: string | null;
};

export type TripCandidate = {
  eventId: string;
  name: string;
  startDate: string;
  endDate: string;
  why: string;
};

const TRAVEL_WORDS = /\b(flight|fly|flying|trip|vacation|holiday|getaway|hotel|airbnb|travel|journey|retreat|honeymoon|cruise|road ?trip|camping|ski)\b/i;

/** "Flight to Lisbon" → "Lisbon", "Trip: Rome" → "Rome", otherwise the title. */
export function tripNameFrom(title: string): string {
  const m = /\b(?:to|in|at)\s+([A-Z][\p{L}'.-]+(?:\s+[A-Z][\p{L}'.-]+)*)/u.exec(title) ?? /:\s*(.+)$/.exec(title);
  return (m?.[1] ?? title).trim();
}

/**
 * Picks calendar events that look like trips: travel words in the title, or
 * all-day events spanning several days. Skips ones already planned.
 */
export function findTripCandidates(events: CalendarEvent[], trips: Trip[]): TripCandidate[] {
  const out: TripCandidate[] = [];
  for (const e of events) {
    const startDate = toDayString(e.start);
    // All-day events end at midnight after their last day.
    const lastDay = e.allDay ? addDays(toDayString(e.end), -1) : toDayString(e.end);
    const endDate = lastDay < startDate ? startDate : lastDay;
    const multiDay = endDate > startDate;
    const travel = TRAVEL_WORDS.test(e.title);
    if (!travel && !(e.allDay && multiDay)) continue;

    const name = tripNameFrom(e.title);
    const planned = trips.some(
      (t) => t.startDate === startDate || t.name.toLowerCase() === name.toLowerCase(),
    );
    if (planned || out.some((c) => c.startDate === startDate && c.name === name)) continue;

    out.push({
      eventId: e.id,
      name,
      startDate,
      endDate,
      why: travel ? `From “${e.title}”` : `All-day event, ${e.title}`,
    });
  }
  return out.sort((a, b) => a.startDate.localeCompare(b.startDate));
}
