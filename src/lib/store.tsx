import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { today } from './dates';
import { newId } from './id';
import {
  cancelTripReminders,
  scheduleDailyReminder,
  scheduleTripReminders,
} from './notifications';
import { seedState } from './seed';
import type { AppState, Bundle, DailySettings, Item, Trip } from './types';

const STORAGE_KEY = 'pack-it-up/state/v1';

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
  // Trips
  saveTrip: (trip: Omit<Trip, 'id' | 'packed' | 'notificationIds'> & { id?: string }) => Promise<string>;
  deleteTrip: (id: string) => void;
  togglePacked: (tripId: string, key: string) => void;
  resetPacked: (tripId: string) => void;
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
        if (raw) setState(JSON.parse(raw) as AppState);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const mapBundle = useCallback((id: string, fn: (b: Bundle) => Bundle) => {
    setState((s) => ({ ...s, bundles: s.bundles.map((b) => (b.id === id ? fn(b) : b)) }));
  }, []);

  const mapTrip = useCallback((id: string, fn: (t: Trip) => Trip) => {
    setState((s) => ({ ...s, trips: s.trips.map((t) => (t.id === id ? fn(t) : t)) }));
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
        const item: Item = { id: newId(), name: name.trim(), perDays: null, lastMinute: false };
        mapBundle(bundleId, (b) => ({ ...b, items: [...b.items, item] }));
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
        setState((s) => ({ ...s, trips: s.trips.filter((t) => t.id !== id) }));
      },
      togglePacked(tripId, key) {
        mapTrip(tripId, (t) => ({ ...t, packed: { ...t.packed, [key]: !t.packed[key] } }));
      },
      resetPacked(tripId) {
        mapTrip(tripId, (t) => ({ ...t, packed: {} }));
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
    [state, ready, mapBundle, mapTrip],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
