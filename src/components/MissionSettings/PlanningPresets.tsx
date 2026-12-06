import React, {useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {Portal} from 'react-native-portalize';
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
  kind,
  label,
  weight,
  index,
  onApply,
}: PlanningPresetsProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [presets, setPresets] = useState<PlanningPreset[]>([]);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const close = () => {
    setIsOpen(false);
    setName('');
  };

  const run = async (operation?: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await operation?.();
      setPresets(await listPlanningPresets(kind));
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Could not update presets.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        accessibilityLabel={`${label} presets`}
        onPress={() => {
          setPresets([]);
          setIsOpen(true);
          run();
        }}
        disabled={busy}>
        <Text style={styles.weightTextCenter}>▾</Text>
      </TouchableOpacity>
      {isOpen && (
        <Portal>
          <View style={popupStyles.overlay}>
            <TouchableOpacity
              style={popupStyles.backdrop}
              activeOpacity={1}
              accessibilityLabel="Dismiss presets"
              onPress={close}
            />
            <View style={popupStyles.panel}>
              <Text style={styles.weightTextBold}>{label} presets</Text>
              <ScrollView
                style={popupStyles.list}
                keyboardShouldPersistTaps="handled">
                {busy && (
                  <Text style={styles.weightText}>Loading presets…</Text>
                )}
                {error !== '' && (
                  <Text accessibilityRole="alert" style={styles.weightText}>
                    {error}
                  </Text>
                )}
                {!busy && !error && presets.length === 0 && (
                  <Text style={styles.weightText}>No saved presets</Text>
                )}
                {presets.map(preset => (
                  <View key={preset.id} style={styles.formRow}>
                    <TouchableOpacity
                      style={{flex: 1}}
                      disabled={busy}
                      onPress={() => {
                        onApply(preset);
                        close();
                      }}>
                      <Text style={styles.weightText}>
                        {preset.name} · {preset.weight} lb · Idx {preset.index}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={busy}
                      accessibilityLabel={`Delete ${preset.name}`}
                      onPress={() =>
                        run(() => deletePlanningPreset(preset.id))
                      }>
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
                onPress={() =>
                  run(async () => {
                    await savePlanningPreset(kind, {
                      name: name.trim(),
                      weight,
                      index,
                    });
                    setName('');
                  })
                }>
                <Text style={styles.addButtonText}>
                  Save current weight and index
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addButton} onPress={close}>
                <Text style={styles.addButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Portal>
      )}
    </>
  );
}

const popupStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  panel: {
    backgroundColor: '#fff',
    padding: 16,
    width: '85%',
    maxWidth: 460,
    maxHeight: '75%',
  },
  list: {
    maxHeight: 220,
  },
});
