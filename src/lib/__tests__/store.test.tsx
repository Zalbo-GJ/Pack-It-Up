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
});
