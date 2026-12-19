import {
  deletePlanningPreset,
  listPlanningPresets,
  savePlanningPreset,
} from '../../../../src/services/db/operations/PlanningPresetOperations';
import {cleanupTestDatabase, setupTestDatabase} from '../testHelpers';
import {CONFIGURATION_PRESETS} from '../../../../src/data/configurationPresets';

describe('Planning presets', () => {
  beforeEach(async () => { await setupTestDatabase(); });
  afterEach(cleanupTestDatabase);

  it('starts with the configuration sheet presets and saves, lists and deletes presets independently by row', async () => {
    const seeded = await listPlanningPresets('configuration');
    expect(seeded).toHaveLength(CONFIGURATION_PRESETS.length);
    await Promise.all(seeded.map(preset => deletePlanningPreset(preset.id)));
    expect(await listPlanningPresets('configuration')).toEqual([]);
    expect(await listPlanningPresets('etc')).toEqual([]);

    const configuration = {name: 'Kit', weight: 250, index: -2.25};
    const etc = {name: 'Kit', weight: 130, index: 0};
    await savePlanningPreset('configuration', configuration);
    await savePlanningPreset('etc', etc);

    const [savedConfiguration] = await listPlanningPresets('configuration');
    expect(savedConfiguration).toMatchObject(configuration);
    expect(await listPlanningPresets('etc')).toEqual([expect.objectContaining(etc)]);
    await deletePlanningPreset(savedConfiguration.id);
    expect(await listPlanningPresets('configuration')).toEqual([]);
    expect(await listPlanningPresets('etc')).toHaveLength(1);
  });
});
