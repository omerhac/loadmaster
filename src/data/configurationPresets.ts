export interface ConfigurationPresetSeed {
  readonly name: string;
  readonly weight: number;
  readonly index: number;
}

export const CONFIGURATION_PRESETS: readonly ConfigurationPresetSeed[] = [
  {name: '03א - רכב קל', weight: 0, index: 0},
  {name: '03א - רכב קל גלגלות בבית גלגל', weight: 637, index: 0},
  {name: '03ב - רכב קל 245 מגולח ללא גלגלות', weight: -240, index: 1.3},
  {name: '03ד - K-Loader', weight: 278, index: 1.1},
  {name: '01א - 92 נוסעים', weight: 0, index: 2.8},
  {name: '01א - 92 נוסעים: גלגלות מתחת למושבים', weight: 637, index: 0.6},
  {name: '01ג - 84 נוסעים', weight: 0, index: 1.8},
  {name: '01ג - 84 נוסעים: גלגלות מתחת למושבים', weight: 637, index: -0.5},
  {name: '01ב - 64 נוסעים', weight: 0, index: 1.0},
  {name: '01ב - 64 נוסעים: גלגלות מתחת למושבים', weight: 637, index: -1.2},
  {name: '04 - גלגלות מורכבות, אפסניה, QOL', weight: 637, index: 0.6},
  {name: 'גלגלות על הרמפה', weight: 160, index: 0.8},
  {name: '05ד - גייסות', weight: 0, index: 0.4},
];
