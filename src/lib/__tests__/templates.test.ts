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
});
