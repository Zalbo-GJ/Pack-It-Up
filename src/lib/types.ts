export type Item = {
  id: string;
  name: string;
  /** Pack one of these for every N days of the trip. null = just one. */
  perDays: number | null;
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

/** Dates are stored as local calendar days: "YYYY-MM-DD". */
export type Trip = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  bundleIds: string[];
  /** Days before the start date to send a reminder (0 = morning of). */
  reminderDays: number[];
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

export type AppState = {
  bundles: Bundle[];
  trips: Trip[];
  daily: DailySettings;
};
