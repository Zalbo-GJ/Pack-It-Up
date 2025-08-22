import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Appearance, Platform } from 'react-native';

import { itemKey, MAX_QUANTITY } from './checklist';
import { today } from './dates';
import { newId } from './id';
import {
  cancelTripReminders,
  scheduleDailyReminder,
  scheduleTripReminders,
} from './notifications';
import type { LibraryBundle } from './library';
import { seedState } from './seed';
import type { AppearancePref, AppState, Bundle, DailySettings, Item, TempUnitPref, Trip } from './types';
import { syncWidgets } from './widgetSync';

const STORAGE_KEY = 'pack-it-up/state/v1';

/** Fills in fields added after a user's data was first saved. */
function migrate(saved: Partial<AppState>): AppState {
  const fresh = seedState();
  return {
    ...fresh,
    ...saved,
    forgotten: saved.forgotten ?? [],
    shopping: saved.shopping ?? [],
    profile: { ...fresh.profile, ...saved.profile },
  } as AppState;
}

const newItem = (name: string): Item => ({ id: newId(), name: name.trim(), perDays: null, lastMinute: false });

type Store = {
  state: AppState;
  ready: boolean;
  // Bundles
  createBundle: (name: string, emoji: string, color?: string) => Bundle;
  updateBundle: (id: string, patch: Partial<Omit<Bundle, 'id' | 'items'>>) => void;
  deleteBundle: (id: string) => void;
  addItem: (bundleId: string, name: string) => void;
  updateItem: (bundleId: string, itemId: string, patch: Partial<Omit<Item, 'id'>>) => void;
  removeItem: (bundleId: string, itemId: string) => void;
  /** Adds several items at once (quick-add), skipping ones already in the bundle. */
  addItems: (bundleId: string, names: string[]) => void;
  addLibraryBundle: (template: LibraryBundle) => Bundle;
  // Trips
  saveTrip: (trip: Omit<Trip, 'id' | 'packed' | 'notificationIds'> & { id?: string }) => Promise<string>;
  deleteTrip: (id: string) => void;
  togglePacked: (tripId: string, key: string) => void;
  /** Sets how many of an item to pack on this trip; null goes back to the bundle's amount. */
  setTripQuantity: (tripId: string, key: string, quantity: number | null) => void;
  resetPacked: (tripId: string) => void;
  addTripExtra: (tripId: string, name: string) => void;
  removeTripExtra: (tripId: string, itemId: string) => void;
  // Forgot-it log
  logForgotten: (entry: { name: string; tripName: string; bundleId: string | null }) => void;
  dismissForgotten: (id: string) => void;
  // Shopping list
  addShopping: (name: string, tripId: string | null) => void;
  toggleShopping: (id: string) => void;
  removeShopping: (id: string) => void;
  clearBought: () => void;
  /** Adds the item to the shopping list for this trip, or removes it if it's already there. */
  toggleNeedToBuy: (tripId: string, name: string) => void;
  // Return trip & documents
  toggleReturnPacked: (tripId: string, key: string) => void;
  finishTrip: (tripId: string, unusedKeys: string[]) => void;
  reopenTrip: (tripId: string) => void;
  addTripDoc: (tripId: string, label: string, value: string) => void;
  removeTripDoc: (tripId: string, docId: string) => void;
  setPassportExpiry: (date: string | null) => void;
  setAppearance: (appearance: AppearancePref) => void;
  setTempUnit: (tempUnit: TempUnitPref) => void;
  /** Replaces everything with a backup and reschedules its reminders. */
  importState: (saved: Partial<AppState>) => Promise<void>;
  /** Erases everything on this phone and starts over with the starter bundles. */
  resetAll: () => Promise<void>;
  // Daily
  updateDaily: (patch: Partial<Omit<DailySettings, 'checked' | 'checkedOn' | 'notificationId'>>) => Promise<void>;
  toggleDailyChecked: (key: string) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(seedState);
  const [ready, setReady] = useState(false);
  // Latest state for async actions that run after awaits.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setState(migrate(JSON.parse(raw) as Partial<AppState>));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // Overrides the phone's light/dark setting app-wide (screens, pickers, status bar).
  const appearance = state.profile.appearance;
  useEffect(() => {
    if (Platform.OS === 'web') return;
    Appearance.setColorScheme(appearance === 'system' ? 'unspecified' : appearance);
  }, [appearance]);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    syncWidgets(state);
  }, [state, ready]);

  const mapBundle = useCallback((id: string, fn: (b: Bundle) => Bundle) => {
    setState((s) => ({ ...s, bundles: s.bundles.map((b) => (b.id === id ? fn(b) : b)) }));
  }, []);

  const mapTrip = useCallback((id: string, fn: (t: Trip) => Trip) => {
    setState((s) => ({ ...s, trips: s.trips.map((t) => (t.id === id ? fn(t) : t)) }));
  }, []);

  // Replaces everything (a restored backup, or a fresh start) and reschedules reminders.
  const replaceAll = useCallback(async (saved: Partial<AppState>) => {
    const next = migrate(saved);
    const current = stateRef.current;
    // Clear this phone's reminders, then schedule the backup's ones.
    await Promise.all(current.trips.map((t) => cancelTripReminders(t).catch(() => {})));
    await scheduleDailyReminder({ ...current.daily, enabled: false }).catch(() => null);
    const trips = await Promise.all(
      next.trips.map(async (t) => ({
        ...t,
        notificationIds: t.endDate >= today() ? await scheduleTripReminders({ ...t, notificationIds: [] }).catch(() => []) : [],
      })),
    );
    const notificationId = await scheduleDailyReminder({ ...next.daily, notificationId: null }).catch(() => null);
    setState({ ...next, trips, daily: { ...next.daily, notificationId } });
  }, []);

  const store = useMemo<Store>(
    () => ({
      state,
      ready,

      createBundle(name, emoji, color) {
        const bundle: Bundle = { id: newId(), name, emoji, color, items: [] };
        setState((s) => ({ ...s, bundles: [...s.bundles, bundle] }));
        return bundle;
      },
      updateBundle(id, patch) {
        mapBundle(id, (b) => ({ ...b, ...patch }));
      },
      deleteBundle(id) {
        setState((s) => ({
          ...s,
          bundles: s.bundles.filter((b) => b.id !== id),
          trips: s.trips.map((t) => ({ ...t, bundleIds: t.bundleIds.filter((b) => b !== id) })),
          daily: s.daily.bundleId === id ? { ...s.daily, bundleId: null } : s.daily,
        }));
      },
      addItem(bundleId, name) {
        mapBundle(bundleId, (b) => ({ ...b, items: [...b.items, newItem(name)] }));
      },
      updateItem(bundleId, itemId, patch) {
        mapBundle(bundleId, (b) => ({
          ...b,
          items: b.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
        }));
      },
      removeItem(bundleId, itemId) {
        mapBundle(bundleId, (b) => ({ ...b, items: b.items.filter((i) => i.id !== itemId) }));
      },
      addItems(bundleId, names) {
        mapBundle(bundleId, (b) => {
          const have = new Set(b.items.map((i) => itemKey(i.name)));
          const fresh = names.filter((n) => n.trim() && !have.has(itemKey(n)));
          return { ...b, items: [...b.items, ...fresh.map(newItem)] };
        });
      },
      addLibraryBundle(template) {
        const bundle: Bundle = {
          id: newId(),
          name: template.name,
          emoji: template.emoji,
          items: template.items.map((it) => {
            const [name, opts] = typeof it === 'string' ? [it, {}] : it;
            return { ...newItem(name), ...opts };
          }),
        };
        setState((s) => ({ ...s, bundles: [...s.bundles, bundle] }));
        return bundle;
      },

      async saveTrip(input) {
        const existing = input.id ? stateRef.current.trips.find((t) => t.id === input.id) : undefined;
        const trip: Trip = {
          packed: {},
          notificationIds: [],
          ...existing,
          ...input,
          id: existing?.id ?? newId(),
        };
        const notificationIds = await scheduleTripReminders(trip).catch(() => []);
        const saved = { ...trip, notificationIds };
        setState((s) => ({
          ...s,
          trips: existing ? s.trips.map((t) => (t.id === saved.id ? saved : t)) : [...s.trips, saved],
        }));
        return saved.id;
      },
      deleteTrip(id) {
        const trip = stateRef.current.trips.find((t) => t.id === id);
        if (trip) cancelTripReminders(trip).catch(() => {});
        setState((s) => ({
          ...s,
          trips: s.trips.filter((t) => t.id !== id),
          // Keep what still needs buying, just no longer tied to a trip.
          shopping: s.shopping.map((i) => (i.tripId === id ? { ...i, tripId: null } : i)),
        }));
      },
      setTripQuantity(tripId, key, quantity) {
        mapTrip(tripId, (t) => {
          const quantities = { ...t.quantities };
          if (quantity === null) delete quantities[key];
          else quantities[key] = Math.min(MAX_QUANTITY, Math.max(1, Math.round(quantity)));
          return { ...t, quantities };
        });
      },
      togglePacked(tripId, key) {
        mapTrip(tripId, (t) => ({ ...t, packed: { ...t.packed, [key]: !t.packed[key] } }));
      },
      resetPacked(tripId) {
        mapTrip(tripId, (t) => ({ ...t, packed: {} }));
      },
      addTripExtra(tripId, name) {
        if (!name.trim()) return;
        mapTrip(tripId, (t) =>
          (t.extras ?? []).some((i) => itemKey(i.name) === itemKey(name))
            ? t
            : { ...t, extras: [...(t.extras ?? []), newItem(name)] },
        );
      },
      removeTripExtra(tripId, itemId) {
        mapTrip(tripId, (t) => ({ ...t, extras: (t.extras ?? []).filter((i) => i.id !== itemId) }));
      },

      toggleReturnPacked(tripId, key) {
        mapTrip(tripId, (t) => ({ ...t, returnPacked: { ...t.returnPacked, [key]: !t.returnPacked?.[key] } }));
      },
      finishTrip(tripId, unusedKeys) {
        mapTrip(tripId, (t) => ({ ...t, finishedOn: today(), unused: unusedKeys }));
      },
      reopenTrip(tripId) {
        mapTrip(tripId, (t) => ({ ...t, finishedOn: undefined }));
      },
      addTripDoc(tripId, label, value) {
        if (!label.trim() && !value.trim()) return;
        const doc = { id: newId(), label: label.trim() || 'Note', value: value.trim() };
        mapTrip(tripId, (t) => ({ ...t, docs: [...(t.docs ?? []), doc] }));
      },
      removeTripDoc(tripId, docId) {
        mapTrip(tripId, (t) => ({ ...t, docs: (t.docs ?? []).filter((d) => d.id !== docId) }));
      },
      setTempUnit(tempUnit) {
        setState((s) => ({ ...s, profile: { ...s.profile, tempUnit } }));
      },
      setAppearance(appearance) {
        setState((s) => ({ ...s, profile: { ...s.profile, appearance } }));
      },
      setPassportExpiry(date) {
        setState((s) => ({ ...s, profile: { ...s.profile, passportExpiry: date } }));
      },
      importState: replaceAll,
      async resetAll() {
        await replaceAll(seedState());
      },

      logForgotten({ name, tripName, bundleId }) {
        if (!name.trim()) return;
        setState((s) => {
          const bundles = bundleId
            ? s.bundles.map((b) =>
                b.id === bundleId && !b.items.some((i) => itemKey(i.name) === itemKey(name))
                  ? { ...b, items: [...b.items, newItem(name)] }
                  : b,
              )
            : s.bundles;
          const entry = { id: newId(), name: name.trim(), tripName, loggedOn: today(), bundleId };
          return { ...s, bundles, forgotten: [entry, ...s.forgotten] };
        });
      },
      dismissForgotten(id) {
        setState((s) => ({ ...s, forgotten: s.forgotten.filter((f) => f.id !== id) }));
      },

      addShopping(name, tripId) {
        if (!name.trim()) return;
        const item = { id: newId(), name: name.trim(), tripId, bought: false };
        setState((s) => ({ ...s, shopping: [...s.shopping, item] }));
      },
      toggleShopping(id) {
        setState((s) => ({ ...s, shopping: s.shopping.map((i) => (i.id === id ? { ...i, bought: !i.bought } : i)) }));
      },
      removeShopping(id) {
        setState((s) => ({ ...s, shopping: s.shopping.filter((i) => i.id !== id) }));
      },
      clearBought() {
        setState((s) => ({ ...s, shopping: s.shopping.filter((i) => !i.bought) }));
      },
      toggleNeedToBuy(tripId, name) {
        setState((s) => {
          const match = s.shopping.find((i) => i.tripId === tripId && itemKey(i.name) === itemKey(name));
          return match
            ? { ...s, shopping: s.shopping.filter((i) => i.id !== match.id) }
            : { ...s, shopping: [...s.shopping, { id: newId(), name: name.trim(), tripId, bought: false }] };
        });
      },

      async updateDaily(patch) {
        const next = { ...stateRef.current.daily, ...patch };
        const notificationId = await scheduleDailyReminder(next).catch(() => null);
        setState((s) => ({ ...s, daily: { ...s.daily, ...patch, notificationId } }));
      },
      toggleDailyChecked(key) {
        setState((s) => {
          // Checks only count for today; a new day starts fresh.
          const fresh = s.daily.checkedOn !== today();
          const checked = fresh ? {} : s.daily.checked;
          return {
            ...s,
            daily: { ...s.daily, checkedOn: today(), checked: { ...checked, [key]: !checked[key] } },
          };
        });
      },
    }),
    [state, ready, mapBundle, mapTrip, replaceAll],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
