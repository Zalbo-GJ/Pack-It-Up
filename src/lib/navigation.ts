import { router } from 'expo-router';

/**
 * Back if there's somewhere to go back to, otherwise Home. Screens can be
 * opened directly (a tapped reminder, a deep link) with nothing behind them.
 */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
