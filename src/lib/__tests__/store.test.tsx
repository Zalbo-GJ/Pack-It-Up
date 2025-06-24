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
});
