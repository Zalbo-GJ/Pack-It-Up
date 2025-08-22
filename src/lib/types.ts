export type Item = {
  id: string;
  name: string;
  /** Pack one of these for every N days of the trip. null = a fixed amount. */
  perDays: number | null;
  /** The fixed amount to pack when perDays is null. Missing = 1. */
  count?: number;
  /** Used daily until you leave (toothbrush, charger) — pack at the last minute. */
  lastMinute: boolean;
};

export type Bundle = {
  id: string;
  name: string;
  emoji: string;
  /** Accent color (#RRGGBB). Older saved bundles may not have one. */
  color?: string;
  items: Item[];
};

export type TripDoc = { id: string; label: string; value: string };

export type TripType = 'beach' | 'city' | 'business' | 'camping' | 'ski';

/** A place picked from the city search; coordinates drive the forecast. */
export type Destination = {
  name: string;
  /** Region / country line shown under the name. */
  detail: string;
  latitude: number;
  longitude: number;
};

/** Dates are stored as local calendar days: "YYYY-MM-DD". */
export type Trip = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  type?: TripType;
  destination?: Destination;
  bundleIds: string[];
  /** One-off items for just this trip (smart picks, weather suggestions). */
  extras?: Item[];
  /** Checklist key -> repacked for the trip home. */
  returnPacked?: Record<string, boolean>;
  /** "YYYY-MM-DD" the trip was marked finished. */
  finishedOn?: string;
  /** Checklist keys packed but not used, recorded when the trip is finished. */
  unused?: string[];
  /** Booking references and notes, e.g. "Flight" → "TP 1234". */
  docs?: TripDoc[];
  /** Days before the start date to send a reminder (0 = morning of). */
  reminderDays: number[];
  /** Extra reminders at a chosen local date and time, "YYYY-MM-DDTHH:mm". */
  customReminders?: string[];
  /** Checklist key -> amount to pack on this trip, overriding the bundle's. */
  quantities?: Record<string, number>;
  /** Checklist key -> packed. */
  packed: Record<string, boolean>;
  notificationIds: string[];
};

export type DailySettings = {
  enabled: boolean;
  hour: number;
  minute: number;
  bundleId: string | null;
  /** "YYYY-MM-DD" the checks below belong to; they reset each day. */
  checkedOn: string;
  checked: Record<string, boolean>;
  notificationId: string | null;
};

/** Something you forgot on a trip, so it can be suggested next time. */
export type ForgotEntry = {
  id: string;
  name: string;
  tripName: string;
  /** "YYYY-MM-DD" it was logged. */
  loggedOn: string;
  /** The bundle it was added to, if any. */
  bundleId: string | null;
};

export type ShoppingItem = {
  id: string;
  name: string;
  /** Trip it's needed for, if any (shown as "for Tokyo"). */
  tripId: string | null;
  bought: boolean;
};

export type AppState = {
  bundles: Bundle[];
  trips: Trip[];
  daily: DailySettings;
  forgotten: ForgotEntry[];
  shopping: ShoppingItem[];
  profile: Profile;
};

/** Light or dark theme, or follow the phone's setting. */
export type AppearancePref = 'system' | 'light' | 'dark';

/** Forecast temperatures: from the phone's region, or always °C / °F. */
export type TempUnitPref = 'auto' | 'C' | 'F';

export type Profile = {
  /** "YYYY-MM-DD", used to warn before trips. */
  passportExpiry: string | null;
  appearance: AppearancePref;
  tempUnit: TempUnitPref;
};
