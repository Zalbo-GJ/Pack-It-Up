import { seedState } from '../seed';
import { suggestedPicks, templateBundleIds, templateFor, TEMPLATES } from '../templates';

const { bundles } = seedState();
const id = (name: string) => bundles.find((b) => b.name === name)!.id;

describe('templates', () => {
  it('pre-selects matching starter bundles', () => {
    const beach = templateFor('beach')!;
    expect(templateBundleIds(beach, bundles)).toEqual([
      id('Hygiene Essentials'),
      id('Shower Kit'),
      id('Clothes'),
      id('Tech & Chargers'),
      id('Documents'),
    ]);
    expect(templateBundleIds(templateFor('camping')!, bundles)).toEqual([id('Hygiene Essentials'), id('Clothes')]);
  });

  it('every template has a unique type and some picks', () => {
    expect(new Set(TEMPLATES.map((t) => t.type)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) expect(t.picks.length).toBeGreaterThan(0);
  });

  it('skips picks already covered by selected bundles or added to the trip', () => {
    const city = templateFor('city')!;
    // Tech & Chargers already has a power bank.
    const picks = suggestedPicks(city, bundles, [id('Tech & Chargers')], ['umbrella']);
    expect(picks).toEqual(['Comfortable shoes', 'Day bag', 'Reusable bottle']);
  });
});
