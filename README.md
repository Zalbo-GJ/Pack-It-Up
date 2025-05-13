# Pack It Up 🧳

Never forget the toothbrush again. Build reusable **bundles** of things you always pack together, attach them to a **trip**, and get **reminders** to pack before you leave.

## Features

- **Bundles** — reusable kits (Hygiene Essentials, Shower Kit, Clothes…). Six starter bundles included.
- **Smart quantities** — mark items "1/day" or "1 per 2 days" and the checklist scales with trip length.
- **Last-minute items** — things you still use daily (toothbrush, charger) get their own "pack right before you leave" section.
- **Trips** — pick dates and bundles; items shared by several bundles are merged into one checklist.
- **Reminders** — 1 week / 3 days / day before (6 pm) and morning of (7 am).
- **Daily check** — a repeating "before you head out" reminder with a checklist that resets every day.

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
  (tabs)/           Trips, Bundles, Daily tabs
  bundle/[id].tsx   bundle editor
  trip/edit.tsx     create / edit a trip
  trip/[id].tsx     packing checklist
src/lib/            store (AsyncStorage), checklist merge logic, notifications, dates
src/components/     shared UI and date/time pickers
```

## Checks

```bash
npx tsc --noEmit
npx expo lint
```
