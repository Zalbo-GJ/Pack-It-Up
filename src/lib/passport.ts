import { addDays, daysBetween, formatFullDay } from './dates';
import type { Trip } from './types';

/** Many countries require at least six months of validity after you leave. */
export const VALIDITY_DAYS = 183;

export type PassportWarning = { level: 'expired' | 'soon'; message: string };

export function passportWarning(expiry: string | null, trip: Pick<Trip, 'startDate' | 'endDate'>): PassportWarning | null {
  if (!expiry) return null;
  if (expiry < trip.startDate) {
    return { level: 'expired', message: `Your passport expires ${formatFullDay(expiry)} — before this trip starts.` };
  }
  if (expiry < addDays(trip.endDate, VALIDITY_DAYS)) {
    const months = Math.max(0, Math.floor(daysBetween(trip.endDate, expiry) / 30));
    return {
      level: 'soon',
      message: `Your passport expires ${formatFullDay(expiry)}, ${months} ${months === 1 ? 'month' : 'months'} after this trip. Many countries need 6 months left.`,
    };
  }
  return null;
}
