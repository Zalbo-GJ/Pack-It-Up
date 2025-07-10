import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import type { ReactNode } from 'react';

import { StoreProvider, useStore } from '../store';

const wrapper = ({ children }: { children: ReactNode }) => <StoreProvider>{children}</StoreProvider>;

async function setup() {
  const hook = await renderHook(() => useStore(), { wrapper });
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  return hook;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  jest.setSystemTime(new Date(2026, 9, 19, 14, 0));
});
afterEach(() => jest.useRealTimers());

describe('store', () => {
  it('starts with the starter bundles and a daily bundle', async () => {
    const { result } = await setup();
    expect(result.current.state.bundles.map((b) => b.name)).toContain('Hygiene Essentials');
    expect(result.current.state.daily.bundleId).toBeTruthy();
  });

  it('creates and edits bundles and their items', async () => {
    const { result } = await setup();
    let bundleId = '';
    await act(() => {
      bundleId = result.current.createBundle('Beach Day', '🏖️').id;
    });
    await act(() => result.current.addItem(bundleId, '  Sunscreen  '));
    const added = () => result.current.state.bundles.find((b) => b.id === bundleId)!;
    expect(added().items).toHaveLength(1);
    expect(added().items[0].name).toBe('Sunscreen');

    const itemId = added().items[0].id;
    await act(() => result.current.updateItem(bundleId, itemId, { perDays: 2, lastMinute: true }));
    expect(added().items[0]).toMatchObject({ perDays: 2, lastMinute: true });

    await act(() => result.current.removeItem(bundleId, itemId));
    expect(added().items).toHaveLength(0);
  });

  it('saves a trip, schedules its future reminders, and keeps packed state when edited', async () => {
    const { result } = await setup();
    const bundleId = result.current.state.bundles[0].id;
    let tripId = '';
    await act(async () => {
      tripId = await result.current.saveTrip({
        name: 'Miami',
        startDate: '2026-10-26',
        endDate: '2026-10-29',
        bundleIds: [bundleId],
        reminderDays: [7, 3, 0],
      });
    });
    const trip = () => result.current.state.trips.find((t) => t.id === tripId)!;
    // 7 days before is today at 6pm (still ahead), so all three are scheduled.
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(3);
    expect(trip().notificationIds).toHaveLength(3);

    await act(() => result.current.togglePacked(tripId, 'toothpaste'));
    expect(trip().packed.toothpaste).toBe(true);

    const oldIds = trip().notificationIds;
    await act(async () => {
      await result.current.saveTrip({ ...trip(), name: 'Miami Beach', reminderDays: [1] });
    });
    expect(trip().name).toBe('Miami Beach');
    expect(trip().packed.toothpaste).toBe(true);
    expect(trip().notificationIds).toHaveLength(1);
    for (const id of oldIds) expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(id);

    await act(() => result.current.resetPacked(tripId));
    expect(trip().packed).toEqual({});
  });

  it('removes a deleted bundle from trips and the daily check', async () => {
    const { result } = await setup();
    const dailyBundle = result.current.state.daily.bundleId!;
    await act(async () => {
      await result.current.saveTrip({
        name: 'Work trip',
        startDate: '2026-11-02',
        endDate: '2026-11-03',
        bundleIds: [dailyBundle],
        reminderDays: [],
      });
    });
    await act(() => result.current.deleteBundle(dailyBundle));
    expect(result.current.state.trips[0].bundleIds).toEqual([]);
    expect(result.current.state.daily.bundleId).toBeNull();
  });

  it('deletes a trip and cancels its reminders', async () => {
    const { result } = await setup();
    let tripId = '';
    await act(async () => {
      tripId = await result.current.saveTrip({
        name: 'Gone',
        startDate: '2026-10-30',
        endDate: '2026-10-31',
        bundleIds: [],
        reminderDays: [1],
      });
    });
    const ids = result.current.state.trips[0].notificationIds;
    await act(() => result.current.deleteTrip(tripId));
    expect(result.current.state.trips).toHaveLength(0);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(ids[0]);
  });

  it('resets daily ticks on a new day', async () => {
    const { result } = await setup();
    await act(() => result.current.toggleDailyChecked('keys'));
    expect(result.current.state.daily.checked).toEqual({ keys: true });

    jest.setSystemTime(new Date(2026, 9, 20, 8, 0));
    await act(() => result.current.toggleDailyChecked('wallet'));
    expect(result.current.state.daily.checked).toEqual({ wallet: true });
    expect(result.current.state.daily.checkedOn).toBe('2026-10-20');
  });

  it('turns the daily reminder on and off', async () => {
    const { result } = await setup();
    await act(async () => {
      await result.current.updateDaily({ enabled: true, hour: 8, minute: 15 });
    });
    expect(result.current.state.daily.notificationId).toMatch(/^notif-/);
    await act(async () => {
      await result.current.updateDaily({ enabled: false });
    });
    expect(result.current.state.daily.notificationId).toBeNull();
  });

  it('adds and removes one-off trip extras without duplicates', async () => {
    const { result } = await setup();
    let tripId = '';
    await act(async () => {
      tripId = await result.current.saveTrip({
        name: 'Beach', startDate: '2026-11-02', endDate: '2026-11-05', bundleIds: [], reminderDays: [],
      });
    });
    await act(() => result.current.addTripExtra(tripId, 'Sunscreen'));
    await act(() => result.current.addTripExtra(tripId, ' sunscreen '));
    const extras = () => result.current.state.trips[0].extras ?? [];
    expect(extras().map((i) => i.name)).toEqual(['Sunscreen']);
    await act(() => result.current.removeTripExtra(tripId, extras()[0].id));
    expect(extras()).toEqual([]);
  });

  it('logs forgotten items and adds them to the chosen bundle once', async () => {
    const { result } = await setup();
    const tech = result.current.state.bundles.find((b) => b.name === 'Tech & Chargers')!;
    await act(() => result.current.logForgotten({ name: 'Laptop charger', tripName: 'Tokyo', bundleId: tech.id }));
    await act(() => result.current.logForgotten({ name: 'laptop charger', tripName: 'Paris', bundleId: tech.id }));
    const techNow = result.current.state.bundles.find((b) => b.id === tech.id)!;
    expect(techNow.items.filter((i) => i.name.toLowerCase() === 'laptop charger')).toHaveLength(1);
    expect(result.current.state.forgotten.map((f) => f.tripName)).toEqual(['Paris', 'Tokyo']);

    await act(() => result.current.dismissForgotten(result.current.state.forgotten[0].id));
    expect(result.current.state.forgotten).toHaveLength(1);
  });

  it('manages the shopping list and need-to-buy toggles', async () => {
    const { result } = await setup();
    await act(() => result.current.toggleNeedToBuy('trip1', 'Toothpaste'));
    await act(() => result.current.addShopping('Batteries', null));
    expect(result.current.state.shopping.map((i) => i.name)).toEqual(['Toothpaste', 'Batteries']);

    await act(() => result.current.toggleNeedToBuy('trip1', 'toothpaste'));
    expect(result.current.state.shopping.map((i) => i.name)).toEqual(['Batteries']);

    await act(() => result.current.toggleShopping(result.current.state.shopping[0].id));
    expect(result.current.state.shopping[0].bought).toBe(true);
    await act(() => result.current.clearBought());
    expect(result.current.state.shopping).toEqual([]);
  });

  it('upgrades data saved before v2', async () => {
    const old = { bundles: [], trips: [], daily: { enabled: false, hour: 7, minute: 30, bundleId: null, checkedOn: '2026-10-19', checked: {}, notificationId: null } };
    await AsyncStorage.setItem('pack-it-up/state/v1', JSON.stringify(old));
    const { result } = await setup();
    expect(result.current.state.forgotten).toEqual([]);
    expect(result.current.state.shopping).toEqual([]);
    expect(result.current.state.bundles).toEqual([]);
  });

  it('persists to storage and loads it back', async () => {
    const first = await setup();
    await act(() => {
      first.result.current.createBundle('Camping', '⛺');
    });
    await waitFor(async () => {
      const raw = await AsyncStorage.getItem('pack-it-up/state/v1');
      expect(raw).toContain('Camping');
    });
    await first.unmount();

    const second = await setup();
    expect(second.result.current.state.bundles.map((b) => b.name)).toContain('Camping');
  });
});
