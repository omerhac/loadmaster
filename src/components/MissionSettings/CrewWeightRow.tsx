import React from 'react';
import {Text, View} from 'react-native';
import {calculateCrewIndex, calculateLoadmastersWeight} from '../../services/mac';
import {styles} from '../Preview/Preview.styles';
import PlanningNumberCell from './PlanningNumberCell';

interface CrewWeightRowProps {
  name: string;
  count: number;
  fs: number;
  cumulative: number;
  onCountChange?: (count: number) => void;
  onFsChange?: (fs: number) => void;
  onIndexChange?: (index: number) => void;
}

export default function CrewWeightRow({
  name, count, fs, cumulative, onCountChange, onFsChange, onIndexChange,
}: CrewWeightRowProps): React.JSX.Element {
  const index = calculateCrewIndex(count, fs);
  return (
    <View style={styles.weightRow}>
      <View style={[styles.weightCell, styles.colName, styles.crewNameCell]}>
        <Text style={[styles.weightText, styles.crewName]}>{name}</Text>
        <Text style={styles.weightText}>count:</Text>
        <View style={styles.crewCount}>
          {onCountChange
            ? <PlanningNumberCell label={`${name} count`} value={count} onChange={onCountChange} />
            : <Text style={styles.weightTextCenter}>{count}</Text>}
        </View>
      </View>
      <View style={[styles.weightCell, styles.colFs]}>
        {onFsChange
          ? <PlanningNumberCell label={`${name} FS`} value={fs} onChange={onFsChange} />
          : <Text style={styles.weightTextCenter}>{fs.toFixed(2)}</Text>}
      </View>
      <View style={[styles.weightCell, styles.colWeight]}>
        <Text style={styles.weightTextCenter}>{calculateLoadmastersWeight(count).toFixed(2)}</Text>
      </View>
      <View style={[styles.weightCell, styles.colIndex]}>
        {onIndexChange
          ? <PlanningNumberCell label={`${name} Idx`} value={index} onChange={onIndexChange} disabled={count <= 0} />
          : <Text style={styles.weightTextCenter}>{index.toFixed(2)}</Text>}
      </View>
      <View style={[styles.weightCell, styles.colCum]}>
        <Text style={styles.weightTextCenter}>{cumulative.toFixed(2)}</Text>
      </View>
      <View style={[styles.weightCellLast, styles.colAction]} />
    </View>
  );
}
