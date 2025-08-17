// Tunables / simple game config

// Optional higher-level game config (kept in TS for now)
export const GAME_RULES = {
  populationLimit: 100,
  resourceManagement: {
    food: { initialAmount: 1000, consumptionRate: 5 },
    water: { initialAmount: 500, consumptionRate: 2 },
  },
  buildingRules: {
    maxBuildings: 10,
    buildingTypes: ['longhouse', 'forge', 'shrine', 'well', 'watchtower'],
  },
  eventRules: {
    maxEventsPerDay: 3,
    eventTypes: ['harvest', 'wolf_attack', 'disease', 'birth', 'trade', 'festival'],
  },
};

// Tunables used by tick / simulation logic
export const CONSUMPTION = {
  foodPerAdult: 1,
  foodPerChild: 0.6,
  waterPerPerson: 1,
};

export const REPRODUCTION = {
  fertileAgeMin: 18,
  fertileAgeMax: 40,
  baseDailyChance: 0.0008,
  foodGate: 80,
};

export const MORTALITY = {
  oldAgeStart: 60,
  oldAgeDailyDeathChance: 0.01 * 0.6, // 0.006
  diseaseBase: 0.002,
  diseaseLowWaterPenalty: 0.01,
  diseaseLowMoralePenalty: 0.005,
};

export const NAMES_SEED = 'day-one-names';

// ensure this file is treated as a module
export {};