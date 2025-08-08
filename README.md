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

### v3

- **Return-trip mode** — once a trip starts, "Coming home" repacks with easy-to-forget things (chargers, toiletries) first; finishing the trip records what went unused.
- **Insights** — trips taken, days away, most-forgotten items, and things packed but never used (with one-tap removal).
- **Quick-add** — type or dictate "sunscreen, flip flops and a hat" into any add field to add several items at once.
- **Calendar import** — finds flights, hotels and multi-day events in your calendar and offers to plan them.
- **Travel documents** — flight numbers and booking codes per trip, tap to copy; passport-expiry warnings.
- **Bundle library** — ready-made bundles (baby, gym, festival, business, ski, first aid, pets, beach).
- **Backup & restore** — export everything to a file and restore it on another phone.
- **Widgets** — iOS and Android home screen widgets (Android also has a one-row version) with countdown, forecast and packing progress; tap to open the trip.
- **Amounts** — pack a set number of an item or scale with the trip, and change it for one trip right on the checklist.
- **Reminders on any day** — besides the presets, pick your own date and time.
- **Coming home, honestly** — lists only what you packed on the way out, and what you didn't bring.
- **Preferences** — light/dark theme and °C/°F, plus About, privacy policy and delete-all-data.

Publishing to the App Store and Google Play: see [STORE.md](STORE.md) and [PRIVACY.md](PRIVACY.md).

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
  (tabs)/           Home, Bundles, Daily, You tabs
  library.tsx       bundle library
  calendar.tsx      calendar import
  bundle/[id].tsx   bundle editor
  trip/edit.tsx     create / edit a trip
  trip/[id].tsx     packing checklist
src/lib/            store (AsyncStorage), checklist, templates, weather, insights, backup, notifications, dates
src/lib/__tests__/  unit tests for the logic and store
src/components/     shared UI and date/time pickers
```

## Checks

```bash
npm test
npx tsc --noEmit
npx expo lint
```
