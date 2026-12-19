/**
 * MAC Calculation Service Exports
 */

export {
  calculateMACPercent,
  calculateMACPercentFromCG,
  calculateMACIndex,
  calculateAircraftCG,
  calculateAircraftCGFromTotals,
  calculateAdditionalWeightsMACIndex as calculateAdditionalWeightsMAC,
  calculateTotalAircraftWeight,
  calculateFuelMAC,
  calculateFuelIndex,
  getEmptyAircraftMACIndex,
  calculateLoadmastersWeight,
  calculateLoadmastersIndex,
  calculateCrewIndex,
  calculateCrewFs,
  calculateBaseWeight,
  calculateTotalFuelWeight,
  calculateCargoWeight,
  calculateCargoMACIndex,
  calculateTotalIndex,
  calculateZeroFuelWeight,
  calculateConfigurationIndex,
  calculateConfigurationFs,
  calculateCrewGearIndex,
  calculateFoodIndex,
  calculateSafetyGearIndex,
  calculateEtcIndex,
  WEIGHT_STATIONS,
} from './MacCalculationService';

/**
 * MAC Validation Service Exports
 */

export {
  validateMac,
  validateMissionMac,
} from './MacValidationService';

export type { MacValidationResult } from './MacValidationService';
