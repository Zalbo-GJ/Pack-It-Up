# Pack It Up 🧳

Never forget the toothbrush again. Build reusable **bundles** of things you always pack together, attach them to a **trip**, and get **reminders** to pack before you leave.

## Features

- **Bundles** — reusable kits (Hygiene Essentials, Shower Kit, Clothes…). Six starter bundles included.
- **Smart quantities** — mark items "1/day" or "1 per 2 days" and the checklist scales with trip length.
- **Last-minute items** — things you still use daily (toothbrush, charger) get their own "pack right before you leave" section.
- **Trips** — pick dates and bundles; items shared by several bundles are merged into one checklist.
- **Reminders** — 1 week / 3 days / day before (6 pm) and morning of (7 am).
- **Daily check** — a repeating "before you head out" reminder with a checklist that resets every day.

### v2

- **Trip templates & smart picks** — pick Beach, City break, Business, Camping or Ski to pre-select bundles and get suggested extras for that kind of trip.
- **Weather-aware packing** — add a destination; the trip shows the forecast (Open-Meteo, no API key) and suggests rain gear, warm layers or sun protection with one-tap add.
- **Forgot-it log** — log what you forgot on a trip; it's added to a bundle for next time and suggested when you plan new trips.
- **Shopping list** — tap the cart on any checklist item (or add directly on Home) for things to buy before you leave.

## Run it

Requires Node 22+ (`nvm use` picks it up from `.nvmrc`).

```bash
npm install
npx expo start
```

Then scan the QR code with **Expo Go** on your phone (same Wi-Fi). Press `w` to open it in a browser — note that notifications only work on a phone.

## Project layout

```
src/app/            screens (Expo Router — every file is a route)
  (tabs)/           Home, Bundles, Daily tabs
  bundle/[id].tsx   bundle editor
  trip/edit.tsx     create / edit a trip
  trip/[id].tsx     packing checklist
src/lib/            store (AsyncStorage), checklist merge, templates, weather, notifications, dates
src/lib/__tests__/  unit tests for the logic and store
src/components/     shared UI and date/time pickers
```

## Checks

```bash
npm test
npx tsc --noEmit
npx expo lint
```
