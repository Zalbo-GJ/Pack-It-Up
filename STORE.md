# Publishing Pack It Up

Everything needed for the App Store and Google Play. The app side is done
(icons, splash, privacy policy, privacy manifest, store build profiles); the
items marked **You** need your accounts or decisions.

## Before the first submission

| | Step | Who |
|---|---|---|
| 1 | Put a support email in `SUPPORT_EMAIL` (`src/lib/privacy.ts`) and in `PRIVACY.md` | **You** |
| 2 | Host `PRIVACY.md` at a public URL (GitHub Pages, Notion, your site) — both stores ask for it | **You** |
| 3 | Google Play Console account ($25 one-time) and an app named "Pack It Up", package `dev.packitup.app` | **You** |
| 4 | Apple Developer Program ($99/year) and an App Store Connect app with bundle ID `dev.packitup.app` | **You** |
| 5 | Take screenshots (see below) | **You** |
| 6 | Build: `npx eas-cli build --platform android --profile production` (AAB) and `--platform ios --profile production` | Ready |
| 7 | Submit: `npx eas-cli submit --platform android --profile production` (internal track, draft) and `--platform ios` | Ready |

Version numbers: `version` in `app.json` is what people see (1.0.0). Build
numbers are kept by EAS (`appVersionSource: remote`) and go up on every
production build (`autoIncrement`).

## Listing text

**Name:** Pack It Up
**Subtitle (iOS, 30 chars):** Packing lists for every trip
**Short description (Play, 80 chars):** Reusable packing bundles, trip checklists and reminders so you never forget a thing.

**Description:**

> Never forget your charger, toothbrush or passport again.
>
> Pack It Up turns the things you always bring into reusable bundles — Hygiene Essentials, Shower Kit, Tech & Chargers — and builds a checklist for every trip from them.
>
> • Bundles you reuse: set amounts or scale with the trip ("1 a day")
> • Trip checklists with per-trip amounts and last-minute items
> • Reminders a week, three days or a day before — or any day you pick
> • Weather for your destination, with what to pack for it
> • "Coming home" list of only what you brought, with chargers and toiletries first
> • Forgot-it log that adds what you forgot to next time's bundle
> • Shopping list for what you need to buy before leaving
> • Home screen widgets with your countdown, forecast and packing progress
> • Dark mode, °C or °F, calendar import, backups
>
> No account, no ads, no tracking. Everything stays on your phone.

**Keywords (iOS, 100 chars):** packing list,travel,trip planner,checklist,luggage,vacation,suitcase,reminder,packing

**Category:** Travel (secondary: Productivity)
**Age rating:** 4+ (Apple) / Everyone (Google) — no user content sharing, ads, purchases or web browsing.

## Privacy answers

**Apple — App Privacy ("nutrition label"):** *Data Not Collected.* Nothing is
sent to a server we run. Weather requests go to Open-Meteo with only
coordinates and dates, not linked to the person, and aren't used for
tracking.

**Google — Data safety:**
- Does your app collect or share user data? **No.**
- Is data encrypted in transit? **Yes** (HTTPS to Open-Meteo).
- Can users request deletion? **Yes** — You → About → Delete all data, or uninstall.

**Google — App content:** no ads; target audience 18+ (or 13+), not designed
for children; not a news app; no government or financial features.

**Permissions explained (Play review / Apple):**
- Notifications — packing reminders the person sets.
- Calendar (read only) — "Import from calendar" suggests trips from events. Asked only when that is tapped.

## Screenshots

Phone screenshots, portrait. Suggested set, in this order:

1. Home with a trip countdown and "Pack next"
2. Trip checklist with amounts and progress
3. Weather card with packing suggestions
4. Bundle editor (amounts, last-minute)
5. "Coming home" list
6. Home screen widgets

Sizes: Apple needs 6.9" (1320×2868) and 6.5" (1284×2778) iPhone shots; Google
needs at least 2 phone shots (1080×1920 or larger) plus a 1024×500 feature
graphic.
