import React, {useState} from 'react';
import {Alert, Modal, ScrollView, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {
  deletePlanningPreset,
  listPlanningPresets,
  PlanningPreset,
  PlanningPresetKind,
  savePlanningPreset,
} from '../../services/db/operations/PlanningPresetOperations';
import {styles} from '../Preview/Preview.styles';

interface PlanningPresetsProps {
  kind: PlanningPresetKind;
  label: string;
  weight: number;
  index: number;
  onApply: (preset: PlanningPreset) => void;
}

export default function PlanningPresets({
  kind, label, weight, index, onApply,
}: PlanningPresetsProps): React.JSX.Element {
  const [presets, setPresets] = useState<PlanningPreset[] | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const close = () => {
    setPresets(null);
    setName('');
  };

  const run = async (operation?: () => Promise<void>) => {
    setBusy(true);
    try {
      await operation?.();
      setPresets(await listPlanningPresets(kind));
    } catch (error) {
      Alert.alert('Presets', error instanceof Error ? error.message : 'Could not update presets.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TouchableOpacity accessibilityLabel={`${label} presets`} onPress={() => run()} disabled={busy}>
        <Text style={styles.weightTextCenter}>▾</Text>
      </TouchableOpacity>
      <Modal visible={presets !== null} transparent onRequestClose={close}>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0006'}}>
          <View style={{backgroundColor: '#fff', padding: 16, width: '85%', maxWidth: 460, maxHeight: '75%'}}>
            <Text style={styles.weightTextBold}>{label} presets</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {presets?.length === 0 && <Text style={styles.weightText}>No saved presets</Text>}
              {presets?.map(preset => (
                <View key={preset.id} style={styles.formRow}>
                  <TouchableOpacity
                    style={{flex: 1}}
                    disabled={busy}
                    onPress={() => { onApply(preset); close(); }}>
                    <Text style={styles.weightText}>
                      {preset.name} · {preset.weight} lb · Idx {preset.index}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    disabled={busy}
                    accessibilityLabel={`Delete ${preset.name}`}
                    onPress={() => run(() => deletePlanningPreset(preset.id))}>
                    <Text style={styles.weightText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <TextInput
              style={styles.input}
              accessibilityLabel="Preset name"
              placeholder="Preset name"
              value={name}
              onChangeText={setName}
            />
            <TouchableOpacity
              style={styles.addButton}
              disabled={busy || !name.trim()}
              onPress={() => run(async () => {
                await savePlanningPreset(kind, {name: name.trim(), weight, index});
                setName('');
              })}>
              <Text style={styles.addButtonText}>Save current weight and index</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.addButton} onPress={close} disabled={busy}>
              <Text style={styles.addButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}
