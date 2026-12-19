import React, {useState} from 'react';
import {Text, TextInput, TouchableOpacity} from 'react-native';
import {styles} from '../Preview/Preview.styles';

interface PlanningNumberCellProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export default function PlanningNumberCell({
  label, value, onChange, disabled,
}: PlanningNumberCellProps): React.JSX.Element {
  const [draft, setDraft] = useState<string | null>(null);

  if (draft !== null) {
    return (
      <TextInput
        accessibilityLabel={label}
        style={styles.inputSmall}
        value={draft}
        onChangeText={setDraft}
        onEndEditing={({nativeEvent}) => {
          const text = nativeEvent.text.trim();
          const next = Number(text);
          setDraft(null);
          if (text && Number.isFinite(next) && next !== value) {
            onChange(next);
          }
        }}
        keyboardType="numbers-and-punctuation"
        autoFocus
        selectTextOnFocus
      />
    );
  }

  return (
    <TouchableOpacity
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => setDraft(String(value))}>
      <Text style={disabled ? styles.weightTextCenter : styles.inputSmall}>{value.toFixed(2)}</Text>
    </TouchableOpacity>
  );
}
