import {DatabaseFactory} from '../DatabaseService';

export type PlanningPresetKind = 'configuration' | 'etc';

export interface PlanningPreset {
  id: number;
  name: string;
  weight: number;
  index: number;
}

export async function listPlanningPresets(kind: PlanningPresetKind): Promise<PlanningPreset[]> {
  const db = await DatabaseFactory.getDatabase();
  const result = await db.executeQuery(
    'SELECT id, name, weight, weight_index FROM planning_preset WHERE kind = ? ORDER BY name, id;',
    [kind],
  );
  if (result.error) { throw new Error(result.error.message); }
  return result.results.flatMap(({data}) => data ? [{
    id: Number(data.id),
    name: String(data.name),
    weight: Number(data.weight),
    index: Number(data.weight_index),
  }] : []);
}

export async function savePlanningPreset(
  kind: PlanningPresetKind,
  preset: Omit<PlanningPreset, 'id'>,
): Promise<void> {
  const db = await DatabaseFactory.getDatabase();
  const result = await db.executeQuery(
    'INSERT INTO planning_preset (kind, name, weight, weight_index) VALUES (?, ?, ?, ?);',
    [kind, preset.name, preset.weight, preset.index],
  );
  if (result.error) { throw new Error(result.error.message); }
}

export async function deletePlanningPreset(id: number): Promise<void> {
  const db = await DatabaseFactory.getDatabase();
  const result = await db.executeQuery('DELETE FROM planning_preset WHERE id = ?;', [id]);
  if (result.error) { throw new Error(result.error.message); }
}
