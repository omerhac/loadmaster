import {
  deletePlanningPreset,
  listPlanningPresets,
  savePlanningPreset,
} from '../../../../src/services/db/operations/PlanningPresetOperations';
import {cleanupTestDatabase, setupTestDatabase} from '../testHelpers';

describe('Planning presets', () => {
  beforeEach(async () => { await setupTestDatabase(); });
  afterEach(cleanupTestDatabase);

  it('starts empty and saves, lists and deletes presets independently by row', async () => {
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
