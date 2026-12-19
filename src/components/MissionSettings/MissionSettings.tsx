import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Switch } from 'react-native';
import { MissionSettings, FuelDistribution, CargoItem } from '../../types';
import { styles } from '../Preview/Preview.styles';
import LocationDropdown from './LocationDropdown';
import CrewWeightRow from './CrewWeightRow';
import PlanningNumberCell from './PlanningNumberCell';
import PlanningPresets from './PlanningPresets';
import {
  calculateMACIndex,
  calculateMACPercentFromCG,
  calculateFuelIndex,
  calculateAircraftCGFromTotals,
  calculateCrewIndex,
  calculateCrewFs,
  calculateLoadmastersWeight,
  calculateCargoWeight,
  calculateCargoMACIndex,
  calculateConfigurationIndex,
  calculateConfigurationFs,
  calculateCrewGearIndex,
  calculateFoodIndex,
  calculateSafetyGearIndex,
  calculateEtcIndex,
  WEIGHT_STATIONS,
} from '../../services/mac';
import {
  DEFAULT_SAFETY_GEAR_WEIGHT,
  DEFAULT_OUTBOARD_FUEL,
  DEFAULT_INBOARD_FUEL,
  DEFAULT_FUSELAGE_FUEL,
  DEFAULT_AUXILIARY_FUEL,
  DEFAULT_EXTERNAL_FUEL,
  DEFAULT_AIRCRAFT_ID,
  DEFAULT_LOADMASTER_WEIGHT,
  DEFAULT_CARGO_TYPE_ID,
  TAXI_FUEL_WEIGHT,
} from '../../constants';

const DEFAULT_MISSION_SETTINGS: MissionSettings = {
  id: '1',
  name: 'New Mission',
  date: new Date().toISOString().split('T')[0],
  departureLocation: 'Nevatim',
  arrivalLocation: 'Ramat David',
  aircraftIndex: 0,
  aircraftEmptyWeight: 83288,
  loadmasters: 6,
  loadmastersFs: DEFAULT_LOADMASTER_WEIGHT,
  passengers: 0,
  etc: 0,
  etcFs: 0,
  cockpit: 0,
  safetyGearWeight: DEFAULT_SAFETY_GEAR_WEIGHT,
  foodWeight: 0,
  crewGearWeight: 0,
  etcWeight: 0,
  configurationWeights: 0,
  fuelPods: false,
  fuelDistribution: {
    outbd: DEFAULT_OUTBOARD_FUEL,
    inbd: DEFAULT_INBOARD_FUEL,
    aux: DEFAULT_AUXILIARY_FUEL,
    ext: DEFAULT_EXTERNAL_FUEL,
    fuselage: DEFAULT_FUSELAGE_FUEL,
  },
  aircraftId: DEFAULT_AIRCRAFT_ID,
  notes: '',
};

interface MissionSettingsProps {
  settings?: MissionSettings;
  cargoItems: CargoItem[];
  onReturn: () => void;
  onSave: (settings: MissionSettings) => void;
  onAddToMainCargo?: (item: CargoItem, status?: 'inventory' | 'onStage' | 'onDeck') => void;
  onRemoveFromDeck?: (id: string) => void;
  onUpdateItem?: (item: CargoItem) => void;
}

interface CargoTotals {
  cargoWeight: number;
  cargoMACIndex: number;
}

const MissionSettingsComponent: React.FC<MissionSettingsProps> = ({
  settings,
  cargoItems,
  onSave,
  onAddToMainCargo,
  onRemoveFromDeck,
  onUpdateItem,
}) => {
  const [formData, setFormData] = useState<MissionSettings>(settings || DEFAULT_MISSION_SETTINGS);
  const [macIndices, setMacIndices] = useState<Record<string, number>>({});
  const [cargoTotals, setCargoTotals] = useState<CargoTotals>({cargoWeight: 0, cargoMACIndex: 0});
  const [newCargoName, setNewCargoName] = useState('');
  const [newCargoWeight, setNewCargoWeight] = useState('');
  const [newCargoFs, setNewCargoFs] = useState('');

  const onDeckItems = cargoItems.filter(item => item.status === 'onDeck');
  const onDeckItemIds = onDeckItems.map(i => i.id).join(',');
  const missionId = formData?.id ? parseInt(String(formData.id), 10) : null;

  useEffect(() => {
    if (settings) {
      setFormData({
        ...DEFAULT_MISSION_SETTINGS,
        ...settings,
        fuelDistribution: { ...DEFAULT_MISSION_SETTINGS.fuelDistribution, ...settings.fuelDistribution },
      });
    }
  }, [settings]);

  useEffect(() => {
    let cancelled = false;

    const fetchCalculations = async () => {
      if (!missionId || isNaN(missionId)) {return;}

      try {
        // Fetch cargo MAC indices
        const indices: Record<string, number> = {};
        const currentDeckItems = cargoItems.filter(item => item.status === 'onDeck');
        for (const item of currentDeckItems) {
          if (item.id && !cancelled) {
            try {
              const itemId = parseInt(item.id, 10);
              if (!isNaN(itemId)) {
                indices[item.id] = await calculateMACIndex(itemId);
              }
            } catch { indices[item.id] = 0; }
          }
        }
        if (cancelled) {return;}
        setMacIndices(indices);

        const [cargoWeight, cargoMACIndex] = await Promise.all([
          calculateCargoWeight(missionId).catch(() => 0),
          calculateCargoMACIndex(missionId).catch(() => 0),
        ]);
        if (!cancelled) { setCargoTotals({cargoWeight, cargoMACIndex}); }
      } catch (error) {
        console.warn('Failed to fetch calculations:', error);
      }
    };

    fetchCalculations();

    return () => { cancelled = true; };
  }, [missionId, onDeckItemIds, cargoItems]);

  const handleChange = useCallback((name: string, value: string | number | boolean) => {
    if (name.startsWith('fuelDistribution.')) {
      const fuelField = name.split('.')[1] as keyof FuelDistribution;
      setFormData(prev => ({
        ...prev,
        fuelDistribution: { ...prev.fuelDistribution, [fuelField]: typeof value === 'number' ? value : parseInt(String(value), 10) || 0 },
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  }, []);

  const handleNumericChange = useCallback((name: string, value: string) => {
    handleChange(name, parseInt(value, 10) || 0);
  }, [handleChange]);

  const editCrewIndex = (field: 'loadmastersFs' | 'cockpitFs', count: number, index: number) => {
    const fs = calculateCrewFs(count, index);
    if (fs !== undefined) { handleChange(field, fs); }
  };

  const handleSubmit = useCallback(() => {
    onSave({
      ...formData,
      aircraftIndex: typeof formData.aircraftIndex === 'string' ? parseFloat(formData.aircraftIndex) || 0 : formData.aircraftIndex,
    });
  }, [formData, onSave]);

  const handleAddCargo = useCallback(() => {
    if (!onAddToMainCargo) {return;}
    const newItem: CargoItem = {
      id: `cargo-${Date.now()}`,
      cargo_type_id: DEFAULT_CARGO_TYPE_ID,
      name: newCargoName.trim() || `Cargo ${Date.now()}`,
      weight: parseInt(newCargoWeight, 10) || 0,
      length: 50, width: 50, height: 50, cog: 25,
      fs: parseInt(newCargoFs, 10) || 0,
      status: 'onDeck',
      position: { x: 0, y: 0 },
      dock: 'CG',
    };
    onAddToMainCargo(newItem, 'onDeck');
    setNewCargoName('');
    setNewCargoWeight('');
    setNewCargoFs('');
  }, [onAddToMainCargo, newCargoName, newCargoWeight, newCargoFs]);

  const getItemMACIndex = (item: CargoItem): number => item.id ? (macIndices[item.id] ?? 0) : 0;

  const fmt = (num: number | null | undefined): string => {
    if (num === null || num === undefined) {return '-';}
    return num.toFixed(2);
  };

  const fuel = formData.fuelDistribution;
  const totalFuelWeight = fuel.outbd + fuel.inbd + fuel.aux + fuel.ext + fuel.fuselage;
  const baseWeight = formData.aircraftEmptyWeight + formData.configurationWeights +
    calculateLoadmastersWeight(formData.loadmasters + formData.cockpit) +
    formData.crewGearWeight + formData.foodWeight + formData.safetyGearWeight + formData.etcWeight;
  const takeoffWeight = baseWeight + totalFuelWeight + cargoTotals.cargoWeight - TAXI_FUEL_WEIGHT;

  // Calculate individual indices for each item type
  const emptyIdx = Number(formData.aircraftIndex) || 0;
  const configFs = formData.configurationFs ?? WEIGHT_STATIONS.configuration;
  const configIdx = calculateConfigurationIndex(formData.configurationWeights ?? 0, formData.configurationIndex, configFs);
  const setConfiguration = (weight: number, index?: number) => setFormData(prev => ({
    ...prev,
    configurationWeights: weight,
    configurationIndex: index,
    configurationFs: index === undefined
      ? prev.configurationFs
      : calculateConfigurationFs(weight, index) ?? prev.configurationFs,
  }));
  const crewGearIdx = calculateCrewGearIndex(formData.crewGearWeight ?? 0);
  const foodIdx = calculateFoodIndex(formData.foodWeight ?? 0);
  const safetyGearIdx = calculateSafetyGearIndex(formData.safetyGearWeight ?? 0);
  const etcIdx = calculateEtcIndex(formData.etcWeight ?? 0, formData.etcIndex);
  const loadmastersIdx = calculateCrewIndex(formData.loadmasters, formData.loadmastersFs);
  const cockpitIdx = calculateCrewIndex(formData.cockpit, formData.cockpitFs ?? 0);
  const fuelIdx = calculateFuelIndex(fuel);
  const cargoIdx = cargoTotals.cargoMACIndex;

  // Cumulative totals (running total as each row is added)
  let cumulative = 0;
  const emptyCum = (cumulative += emptyIdx);
  const configCum = (cumulative += configIdx);
  const loadmastersCum = (cumulative += loadmastersIdx);
  const cockpitCum = (cumulative += cockpitIdx);
  const crewGearCum = (cumulative += crewGearIdx);
  const foodCum = (cumulative += foodIdx);
  const safetyGearCum = (cumulative += safetyGearIdx);
  const etcCum = (cumulative += etcIdx);
  const baseCum = etcCum;
  const fuelCum = (cumulative += fuelIdx);
  const cargoCum = (cumulative += cargoIdx);
  const macPercent = takeoffWeight > 0
    ? calculateMACPercentFromCG(calculateAircraftCGFromTotals(takeoffWeight, cargoCum))
    : undefined;

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content}>
        <View style={styles.twoColumnRow}>
          {/* Left Column - Weight & Index + Cargo */}
          <View style={styles.column}>
            {/* Weight Breakdown */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Weight & Index</Text>
              </View>
              <View style={styles.weightTable}>
                <View style={styles.weightHeader}>
                  <View style={[styles.weightHeaderCell, styles.colName]}>
                    <Text style={styles.weightHeaderText}>Item</Text>
                  </View>
                  <View style={[styles.weightHeaderCell, styles.colFs]}>
                    <Text style={styles.weightHeaderText}>FS</Text>
                  </View>
                  <View style={[styles.weightHeaderCell, styles.colWeight]}>
                    <Text style={styles.weightHeaderText}>Weight(lb)</Text>
                  </View>
                  <View style={[styles.weightHeaderCell, styles.colIndex]}>
                    <Text style={styles.weightHeaderText}>Idx</Text>
                  </View>
                  <View style={[styles.weightHeaderCell, styles.colCum]}>
                    <Text style={styles.weightHeaderText}>Cumulative</Text>
                  </View>
                  <View style={[styles.weightHeaderCellLast, styles.colAction]}>
                    <Text style={styles.weightHeaderText}>Preset</Text>
                  </View>
                </View>

                <View style={styles.weightRow}>
                  <View style={[styles.weightCell, styles.colName]}>
                    <Text style={styles.weightText}>Empty Weight</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colFs]}>
                    <Text style={styles.weightTextCenter} />
                  </View>
                  <View style={[styles.weightCell, styles.colWeight]}>
                    <TextInput
                      style={styles.inputSmall}
                      value={(formData.aircraftEmptyWeight ?? 0).toString()}
                      onChangeText={(v) => handleNumericChange('aircraftEmptyWeight', v)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colIndex]}>
                    <Text style={styles.weightTextCenter}>{fmt(emptyIdx)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colCum]}>
                    <Text style={styles.weightTextCenter}>{fmt(emptyCum)}</Text>
                  </View>
                  <View style={[styles.weightCellLast, styles.colAction]} />
                </View>

                <View style={styles.weightRow}>
                  <View style={[styles.weightCell, styles.colName]}>
                    <Text style={styles.weightText}>Configuration</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colFs]}>
                    <PlanningNumberCell
                      label="Configuration FS"
                      value={configFs}
                      onChange={(fs) => setFormData(prev => ({
                        ...prev,
                        configurationFs: fs,
                        configurationIndex: prev.configurationWeights === 0 ? prev.configurationIndex : undefined,
                      }))}
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colWeight]}>
                    <PlanningNumberCell
                      label="Configuration weight"
                      value={formData.configurationWeights}
                      onChange={(weight) => setConfiguration(weight)}
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colIndex]}>
                    <PlanningNumberCell
                      label="Configuration Idx"
                      value={configIdx}
                      onChange={(index) => setConfiguration(formData.configurationWeights, index)}
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colCum]}>
                    <Text style={styles.weightTextCenter}>{fmt(configCum)}</Text>
                  </View>
                  <View style={[styles.weightCellLast, styles.colAction]}>
                    <PlanningPresets
                      kind="configuration"
                      label="Configuration"
                      weight={formData.configurationWeights}
                      index={configIdx}
                      onApply={({weight, index}) => setConfiguration(weight, index)}
                    />
                  </View>
                </View>

                <CrewWeightRow
                  name="Loadmasters"
                  count={formData.loadmasters}
                  fs={formData.loadmastersFs}
                  cumulative={loadmastersCum}
                  onCountChange={(count) => handleChange('loadmasters', Math.max(0, Math.trunc(count)))}
                  onFsChange={(fs) => handleChange('loadmastersFs', fs)}
                  onIndexChange={(index) => editCrewIndex('loadmastersFs', formData.loadmasters, index)}
                />
                <CrewWeightRow
                  name="Cockpit"
                  count={formData.cockpit}
                  fs={formData.cockpitFs ?? 0}
                  cumulative={cockpitCum}
                  onCountChange={(count) => handleChange('cockpit', Math.max(0, Math.trunc(count)))}
                  onFsChange={(fs) => handleChange('cockpitFs', fs)}
                  onIndexChange={(index) => editCrewIndex('cockpitFs', formData.cockpit, index)}
                />

                <View style={styles.weightRow}>
                  <View style={[styles.weightCell, styles.colName]}>
                    <Text style={styles.weightText}>Crew Gear</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colFs]}>
                    <Text style={styles.weightTextCenter}>{WEIGHT_STATIONS.crewGear.toFixed(2)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colWeight]}>
                    <TextInput
                      style={styles.inputSmall}
                      value={(formData.crewGearWeight ?? 0).toString()}
                      onChangeText={(v) => handleNumericChange('crewGearWeight', v)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colIndex]}>
                    <Text style={styles.weightTextCenter}>{fmt(crewGearIdx)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colCum]}>
                    <Text style={styles.weightTextCenter}>{fmt(crewGearCum)}</Text>
                  </View>
                  <View style={[styles.weightCellLast, styles.colAction]} />
                </View>

                <View style={styles.weightRow}>
                  <View style={[styles.weightCell, styles.colName]}>
                    <Text style={styles.weightText}>Food</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colFs]}>
                    <Text style={styles.weightTextCenter}>{WEIGHT_STATIONS.food.toFixed(2)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colWeight]}>
                    <TextInput
                      style={styles.inputSmall}
                      value={(formData.foodWeight ?? 0).toString()}
                      onChangeText={(v) => handleNumericChange('foodWeight', v)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colIndex]}>
                    <Text style={styles.weightTextCenter}>{fmt(foodIdx)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colCum]}>
                    <Text style={styles.weightTextCenter}>{fmt(foodCum)}</Text>
                  </View>
                  <View style={[styles.weightCellLast, styles.colAction]} />
                </View>

                <View style={styles.weightRow}>
                  <View style={[styles.weightCell, styles.colName]}>
                    <Text style={styles.weightText}>Safety Gear</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colFs]}>
                    <Text style={styles.weightTextCenter}>{WEIGHT_STATIONS.safetyGear.toFixed(2)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colWeight]}>
                    <TextInput
                      style={styles.inputSmall}
                      value={(formData.safetyGearWeight ?? 0).toString()}
                      onChangeText={(v) => handleNumericChange('safetyGearWeight', v)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colIndex]}>
                    <Text style={styles.weightTextCenter}>{fmt(safetyGearIdx)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colCum]}>
                    <Text style={styles.weightTextCenter}>{fmt(safetyGearCum)}</Text>
                  </View>
                  <View style={[styles.weightCellLast, styles.colAction]} />
                </View>

                <View style={styles.weightRow}>
                  <View style={[styles.weightCell, styles.colName]}>
                    <Text style={styles.weightText}>ETC</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colFs]}>
                    <Text style={styles.weightTextCenter}>{WEIGHT_STATIONS.etc.toFixed(2)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colWeight]}>
                    <PlanningNumberCell
                      label="ETC weight"
                      value={formData.etcWeight}
                      onChange={(weight) => setFormData(prev => ({...prev, etcWeight: weight, etcIndex: undefined}))}
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colIndex]}>
                    <PlanningNumberCell
                      label="ETC Idx"
                      value={etcIdx}
                      onChange={(index) => setFormData(prev => ({...prev, etcIndex: index}))}
                    />
                  </View>
                  <View style={[styles.weightCell, styles.colCum]}>
                    <Text style={styles.weightTextCenter}>{fmt(etcCum)}</Text>
                  </View>
                  <View style={[styles.weightCellLast, styles.colAction]}>
                    <PlanningPresets
                      kind="etc"
                      label="ETC"
                      weight={formData.etcWeight}
                      index={etcIdx}
                      onApply={({weight, index}) => setFormData(prev => ({...prev, etcWeight: weight, etcIndex: index}))}
                    />
                  </View>
                </View>

                <View style={[styles.weightRow, styles.weightRowHighlight]}>
                  <View style={[styles.weightCell, styles.colName]}>
                    <Text style={styles.weightTextBold}>Basic Weight</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colFs]}>
                    <Text style={styles.weightTextCenter} />
                  </View>
                  <View style={[styles.weightCell, styles.colWeight]}>
                    <Text style={[styles.weightTextCenter, { fontWeight: 'bold' }]}>{fmt(baseWeight)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colIndex]}>
                    <Text style={[styles.weightTextCenter, { fontWeight: 'bold' }]}>{fmt(baseCum)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colCum]}>
                    <Text style={[styles.weightTextCenter, { fontWeight: 'bold' }]}>{fmt(baseCum)}</Text>
                  </View>
                  <View style={[styles.weightCellLast, styles.colAction]} />
                </View>

                <View style={styles.weightRow}>
                  <View style={[styles.weightCell, styles.colName]}>
                    <Text style={styles.weightText}>Fuel</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colFs]}>
                    <Text style={styles.weightTextCenter} />
                  </View>
                  <View style={[styles.weightCell, styles.colWeight]}>
                    <Text style={styles.weightTextCenter}>{fmt(totalFuelWeight)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colIndex]}>
                    <Text style={styles.weightTextCenter}>{fmt(fuelIdx)}</Text>
                  </View>
                  <View style={[styles.weightCell, styles.colCum]}>
                    <Text style={styles.weightTextCenter}>{fmt(fuelCum)}</Text>
                  </View>
                  <View style={[styles.weightCellLast, styles.colAction]} />
                </View>

              </View>
            </View>

            {/* Cargo Items - Editable */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Cargo ({onDeckItems.length})</Text>
              </View>
              <View style={styles.cargoTable}>
                <View style={styles.cargoHeader}>
                  <View style={[styles.cargoHeaderCell, styles.colName]}>
                    <Text style={styles.cargoHeaderText}>Item</Text>
                  </View>
                  <View style={[styles.cargoHeaderCell, styles.colFs]}>
                    <Text style={styles.cargoHeaderText}>FS</Text>
                  </View>
                  <View style={[styles.cargoHeaderCell, styles.colWeight]}>
                    <Text style={styles.cargoHeaderText}>Weight(lb)</Text>
                  </View>
                  <View style={[styles.cargoHeaderCell, styles.colIndex]}>
                    <Text style={styles.cargoHeaderText}>Idx</Text>
                  </View>
                  <View style={[styles.cargoHeaderCell, styles.colCum]}>
                    <Text style={styles.cargoHeaderText}>Cumulative</Text>
                  </View>
                  <View style={[styles.cargoHeaderCellLast, styles.colAction]}>
                    <Text style={styles.cargoHeaderText}>⚙</Text>
                  </View>
                </View>

                {/* Add new cargo row */}
                <View style={styles.cargoRow}>
                  <View style={[styles.cargoCell, styles.colName]}>
                    <TextInput
                      style={styles.cargoInput}
                      value={newCargoName}
                      onChangeText={setNewCargoName}
                      placeholder="Name"
                    />
                  </View>
                  <View style={[styles.cargoCell, styles.colFs]}>
                    <TextInput
                      style={styles.cargoInput}
                      value={newCargoFs}
                      onChangeText={setNewCargoFs}
                      keyboardType="numeric"
                      placeholder="FS"
                    />
                  </View>
                  <View style={[styles.cargoCell, styles.colWeight]}>
                    <TextInput
                      style={styles.cargoInput}
                      value={newCargoWeight}
                      onChangeText={setNewCargoWeight}
                      keyboardType="numeric"
                      placeholder="Wt"
                    />
                  </View>
                  <View style={[styles.cargoCell, styles.colIndex]}>
                    <Text style={styles.cargoText}>-</Text>
                  </View>
                  <View style={[styles.cargoCell, styles.colCum]}>
                    <Text style={styles.cargoText}>-</Text>
                  </View>
                  <View style={[styles.cargoCellLast, styles.colAction]}>
                    <TouchableOpacity style={[styles.removeButton, { backgroundColor: '#28a745' }]} onPress={handleAddCargo}>
                      <Text style={styles.removeButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {onDeckItems.map((item, index) => {
                  // Calculate cumulative index up to this item
                  let itemCumIdx = fuelCum; // Start from fuel cumulative
                  for (let i = 0; i <= index; i++) {
                    itemCumIdx += getItemMACIndex(onDeckItems[i]);
                  }
                  return (
                    <View key={item.id || index} style={styles.cargoRow}>
                      <View style={[styles.cargoCell, styles.colName]}>
                        <TextInput
                          style={styles.cargoInput}
                          value={item.name || ''}
                          onChangeText={(v) => onUpdateItem?.({ ...item, name: v })}
                        />
                      </View>
                      <View style={[styles.cargoCell, styles.colFs]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                          <TouchableOpacity
                            style={{ paddingHorizontal: 4, paddingVertical: 2 }}
                            onPress={() => {
                              const newFs = (item.fs ?? 0) - 1;
                              onUpdateItem?.({ ...item, fs: newFs });
                            }}
                          >
                            <Text style={{ fontSize: 12, color: '#007bff', fontWeight: 'bold' }}>◀</Text>
                          </TouchableOpacity>
                          <TextInput
                            style={[styles.cargoInput, { width: 45, textAlign: 'center' }]}
                            value={(item.fs ?? 0).toString()}
                            onChangeText={(v) => onUpdateItem?.({ ...item, fs: parseInt(v, 10) || 0 })}
                            keyboardType="numeric"
                          />
                          <TouchableOpacity
                            style={{ paddingHorizontal: 4, paddingVertical: 2 }}
                            onPress={() => {
                              const newFs = (item.fs ?? 0) + 1;
                              onUpdateItem?.({ ...item, fs: newFs });
                            }}
                          >
                            <Text style={{ fontSize: 12, color: '#007bff', fontWeight: 'bold' }}>▶</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View style={[styles.cargoCell, styles.colWeight]}>
                        <TextInput
                          style={styles.cargoInput}
                          value={(item.weight ?? 0).toString()}
                          onChangeText={(v) => onUpdateItem?.({ ...item, weight: parseInt(v, 10) || 0 })}
                          keyboardType="numeric"
                        />
                      </View>
                      <View style={[styles.cargoCell, styles.colIndex]}>
                        <Text style={styles.cargoText}>{fmt(getItemMACIndex(item))}</Text>
                      </View>
                      <View style={[styles.cargoCell, styles.colCum]}>
                        <Text style={styles.cargoText}>{fmt(itemCumIdx)}</Text>
                      </View>
                      <View style={[styles.cargoCellLast, styles.colAction]}>
                        <TouchableOpacity style={styles.removeButton} onPress={() => onRemoveFromDeck?.(item.id)}>
                          <Text style={styles.removeButtonText}>×</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}

                {onDeckItems.length > 0 && (
                  <View style={[styles.cargoRow, { backgroundColor: '#f0f0f0' }]}>
                    <View style={[styles.cargoCell, styles.colName]}>
                      <Text style={styles.weightTextBold}>Cargo Total</Text>
                    </View>
                    <View style={[styles.cargoCell, styles.colFs]}>
                      <Text style={styles.cargoText}>-</Text>
                    </View>
                    <View style={[styles.cargoCell, styles.colWeight]}>
                      <Text style={styles.weightTextBold}>{fmt(cargoTotals.cargoWeight)}</Text>
                    </View>
                    <View style={[styles.cargoCell, styles.colIndex]}>
                      <Text style={styles.weightTextBold}>{fmt(cargoIdx)}</Text>
                    </View>
                    <View style={[styles.cargoCell, styles.colCum]}>
                      <Text style={styles.weightTextBold}>{fmt(cargoCum)}</Text>
                    </View>
                    <View style={[styles.cargoCellLast, styles.colAction]} />
                  </View>
                )}

                {/* Total Weight Summary */}
                <View style={[styles.cargoRow, styles.weightRowHighlight]}>
                  <View style={[styles.cargoCell, styles.colName]}>
                    <Text style={styles.weightTextBold}>Takeoff Weight</Text>
                  </View>
                  <View style={[styles.cargoCell, styles.colFs]}>
                    <Text style={styles.cargoText}>-</Text>
                  </View>
                  <View style={[styles.cargoCell, styles.colWeight]}>
                    <Text style={[styles.weightTextBold, { fontSize: 13 }]}>{fmt(takeoffWeight)}</Text>
                  </View>
                  <View style={[styles.cargoCell, styles.colIndex]}>
                    <Text style={styles.cargoText}>-</Text>
                  </View>
                  <View style={[styles.cargoCell, styles.colCum]}>
                    <Text style={styles.weightTextBold}>Total Index</Text>
                    <Text style={styles.weightTextBold}>{fmt(cargoCum)}</Text>
                  </View>
                  <View style={[styles.cargoCellLast, styles.colAction]} />
                </View>

                {/* MAC% Display */}
                <View style={{ backgroundColor: '#FFE135', padding: 8, alignItems: 'center', borderTopWidth: 2, borderTopColor: '#000' }}>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#000' }}>
                    MAC: {fmt(macPercent)}%
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Right Column - Flight Info & Fuel */}
          <View style={styles.columnSmall}>
            {/* Flight Info - Editable */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Flight Info</Text>
              </View>
              <View style={styles.formRow}>
                <Text style={styles.formLabel}>Mission</Text>
                <View style={styles.formValue}>
                  <TextInput
                    style={styles.input}
                    value={formData.name}
                    onChangeText={(v) => handleChange('name', v)}
                  />
                </View>
              </View>
              <View style={styles.formRow}>
                <Text style={styles.formLabel}>Date</Text>
                <View style={styles.formValue}>
                  <TextInput
                    style={styles.input}
                    value={formData.date}
                    onChangeText={(v) => handleChange('date', v)}
                  />
                </View>
              </View>
              <View style={styles.formRow}>
                <Text style={styles.formLabel}>Departure</Text>
                <View style={styles.formValue}>
                  <LocationDropdown
                    value={formData.departureLocation}
                    onSelect={(v) => handleChange('departureLocation', v)}
                    placeholder="Select"
                  />
                </View>
              </View>
              <View style={styles.formRow}>
                <Text style={styles.formLabel}>Arrival</Text>
                <View style={styles.formValue}>
                  <LocationDropdown
                    value={formData.arrivalLocation}
                    onSelect={(v) => handleChange('arrivalLocation', v)}
                    placeholder="Select"
                  />
                </View>
              </View>
            </View>

            {/* Fuel Distribution - Editable */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Fuel Distribution</Text>
              </View>
              <View style={styles.fuelTable}>
                <View style={styles.fuelHeader}>
                  <View style={styles.fuelHeaderCell}>
                    <Text style={styles.fuelHeaderText}>OUTBD</Text>
                  </View>
                  <View style={styles.fuelHeaderCell}>
                    <Text style={styles.fuelHeaderText}>INBD</Text>
                  </View>
                  <View style={styles.fuelHeaderCell}>
                    <Text style={styles.fuelHeaderText}>AUX</Text>
                  </View>
                  <View style={styles.fuelHeaderCell}>
                    <Text style={styles.fuelHeaderText}>EXT</Text>
                  </View>
                  <View style={styles.fuelHeaderCellLast}>
                    <Text style={styles.fuelHeaderText}>FUS</Text>
                  </View>
                </View>
                <View style={styles.fuelRow}>
                  <View style={styles.fuelCell}>
                    <TextInput
                      style={styles.fuelInput}
                      value={(fuel.outbd ?? 0).toString()}
                      onChangeText={(v) => handleChange('fuelDistribution.outbd', parseInt(v, 10) || 0)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.fuelCell}>
                    <TextInput
                      style={styles.fuelInput}
                      value={(fuel.inbd ?? 0).toString()}
                      onChangeText={(v) => handleChange('fuelDistribution.inbd', parseInt(v, 10) || 0)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.fuelCell}>
                    <TextInput
                      style={styles.fuelInput}
                      value={(fuel.aux ?? 0).toString()}
                      onChangeText={(v) => handleChange('fuelDistribution.aux', parseInt(v, 10) || 0)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.fuelCell}>
                    <TextInput
                      style={styles.fuelInput}
                      value={(fuel.ext ?? 0).toString()}
                      onChangeText={(v) => handleChange('fuelDistribution.ext', parseInt(v, 10) || 0)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.fuelCellLast}>
                    <TextInput
                      style={styles.fuelInput}
                      value={(fuel.fuselage ?? 0).toString()}
                      onChangeText={(v) => handleChange('fuelDistribution.fuselage', parseInt(v, 10) || 0)}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
                <View style={[styles.fuelRow, styles.weightRowHighlight]}>
                  <View style={[styles.fuelCell, { flex: 2 }]}>
                    <Text style={[styles.fuelText, { fontWeight: 'bold' }]}>Total</Text>
                  </View>
                  <View style={[styles.fuelCellLast, { flex: 3 }]}>
                    <Text style={[styles.fuelText, { fontWeight: 'bold' }]}>{fmt(totalFuelWeight)}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.formRow}>
                <Text style={styles.formLabel}>AR Pods</Text>
                <Switch
                  value={formData.fuelPods}
                  onValueChange={(v) => handleChange('fuelPods', v)}
                  trackColor={{ false: '#ddd', true: '#007bff' }}
                />
              </View>
            </View>

            {/* Save Button */}
            <TouchableOpacity style={styles.saveButton} onPress={handleSubmit}>
              <Text style={styles.saveButtonText}>Save Mission</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default React.memo(MissionSettingsComponent);
