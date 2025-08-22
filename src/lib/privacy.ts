/**
 * The privacy policy shown in the app and published for the app stores
 * (PRIVACY.md mirrors this text). Keep both in sync when the app changes
 * what it stores or sends.
 */
export const PRIVACY_UPDATED = 'October 22, 2026';

/** Where people can reach us about privacy. Set before publishing. */
export const SUPPORT_EMAIL = '';

export const PRIVACY_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'The short version',
    body: [
      'Pack It Up has no accounts, no ads, no analytics and no tracking. Your bundles, trips, checklists and settings are stored only on your phone.',
    ],
  },
  {
    title: 'What stays on your phone',
    body: [
      'Everything you enter — bundles, items, trips, dates, travel documents, notes, the shopping list and your settings — is saved on your device and is never sent to us. We don’t run a server that receives it.',
      'Home screen and Lock Screen widgets show your next trip’s name, dates, countdown and how many items are packed. They never show item names.',
    ],
  },
  {
    title: 'Weather and place search',
    body: [
      'When you search for a destination or open a trip with one, the app asks Open-Meteo (open-meteo.com) for matching places and the forecast. Those requests contain only the text you type in the search, or the destination’s coordinates and trip dates — nothing that identifies you. Open-Meteo’s own privacy policy applies to those requests.',
    ],
  },
  {
    title: 'Calendar',
    body: [
      'If you choose “Import from calendar”, the app asks for permission and reads upcoming events on your phone to suggest trips. Events are read on the device only; nothing is uploaded or changed in your calendar.',
    ],
  },
  {
    title: 'Notifications',
    body: ['Packing reminders are scheduled on your phone. No push service or server is involved.'],
  },
  {
    title: 'Backups',
    body: [
      '“Export backup” creates a file with your data and opens the share sheet. Where it goes — Files, iCloud Drive, Google Drive, a message — is your choice, and that service’s terms apply.',
    ],
  },
  {
    title: 'Deleting your data',
    body: [
      'You can erase everything at any time from You → About → Delete all data, or by uninstalling the app. Because nothing is stored with us, there is nothing else to delete.',
    ],
  },
  {
    title: 'Children',
    body: ['The app isn’t directed at children under 13 and doesn’t knowingly collect information from anyone.'],
  },
  {
    title: 'Changes',
    body: ['If this policy changes, the new version will be published here with a new date.'],
  },
];
