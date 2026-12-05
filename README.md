<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/hero-dark.svg">
  <img src="docs/hero-light.svg" alt="Pack It Up: Reusable packing bundles, trips with weather-aware suggestions, and reminders so you never forget the toothbrush." width="100%">
</picture>

<p align="center">
  <a href="#-quick-start"><img src="https://img.shields.io/badge/Quick_start-30363d?style=for-the-badge" alt="Quick start"></a>
  <br>
  <img src="https://img.shields.io/badge/React_Native-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native"> <img src="https://img.shields.io/badge/Expo-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo"> <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
</p>

<table>
  <tr>
    <td width="50%" valign="top">🧳&nbsp; <b>Bundles:</b> reusable kits like Hygiene or Shower Kit; items can scale per day, and shared items merge into one checklist</td>
    <td width="50%" valign="top">🌦️&nbsp; <b>Weather-aware trips:</b> add a destination to see the forecast and get rain, cold or sun suggestions (Open-Meteo, no key)</td>
  </tr>
  <tr>
    <td width="50%" valign="top">⏰&nbsp; <b>Reminders:</b> a week, 3 days and the day before, the morning you leave, or any date and time you pick</td>
    <td width="50%" valign="top">🏠&nbsp; <b>Coming home:</b> repack what you brought, log what you forgot, and see what you packed but never used</td>
  </tr>
  <tr>
    <td width="50%" valign="top">📱&nbsp; <b>Widgets:</b> iOS and Android home screen widgets with countdown, forecast and packing progress</td>
    <td width="50%" valign="top">🗓️&nbsp; <b>Calendar import and backup:</b> finds flights and hotels in your calendar; export and restore everything to a file</td>
  </tr>
</table>

<h3 align="center">📸 Screens</h3>

<table>
  <tr>
    <td width="33%" align="center" valign="top"><a href="docs/screens/01-home.jpg"><img src="docs/screens/01-home.jpg" alt="Home: Upcoming trip with countdown, forecast and progress" width="260"></a><br><b>Home</b><br><sub>Upcoming trip with countdown, forecast and progress</sub></td>
    <td width="33%" align="center" valign="top"><a href="docs/screens/02-bundles.jpg"><img src="docs/screens/02-bundles.jpg" alt="Bundles: Reusable kits you attach to any trip" width="260"></a><br><b>Bundles</b><br><sub>Reusable kits you attach to any trip</sub></td>
    <td width="33%" align="center" valign="top"><a href="docs/screens/03-library.jpg"><img src="docs/screens/03-library.jpg" alt="Library: Ready-made bundles for baby, gym, ski and more" width="260"></a><br><b>Library</b><br><sub>Ready-made bundles for baby, gym, ski and more</sub></td>
  </tr>
</table>

<a id="-quick-start"></a>

<details>
<summary><b>🚀 Quick start</b></summary>

Requires Node 22+ (`nvm use` reads `.nvmrc`).

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone, or press `w` for the browser (notifications only work on a phone).

```bash
npm test
npx tsc --noEmit
npx expo lint
```

</details>

<details>
<summary><b>🧰 Tech stack</b></summary>

| Layer | Tools |
| --- | --- |
| App | Expo, React Native, Expo Router, TypeScript |
| Storage | AsyncStorage, file export and import for backups |
| Device | expo-notifications, expo-calendar, expo-widgets, haptics, clipboard |
| Data | Open-Meteo forecast API |
| Tests | Jest (jest-expo) for the checklist, store and insights logic |

</details>

<details>
<summary><b>📁 Project structure</b></summary>

```text
src/app/            screens (Expo Router, every file is a route)
  (tabs)/           Home, Bundles, Daily, You
  library.tsx       bundle library
  calendar.tsx      calendar import
  bundle/[id].tsx   bundle editor
  trip/edit.tsx     create or edit a trip
  trip/[id].tsx     packing checklist
src/lib/            store, checklist, templates, weather, insights, backup, notifications
src/lib/__tests__/  unit tests
src/components/     shared UI and pickers
```

</details>

Publishing to the App Store and Google Play: see [STORE.md](STORE.md) and [PRIVACY.md](PRIVACY.md).

<p align="right"><sub>Made by <a href="https://github.com/Zalbo-GJ">Zalbo</a> · more projects on my profile</sub></p>
