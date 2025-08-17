"use strict";
// Tunables / simple game config
Object.defineProperty(exports, "__esModule", { value: true });
exports.NAMES_SEED = exports.MORTALITY = exports.REPRODUCTION = exports.CONSUMPTION = exports.GAME_RULES = void 0;
// Optional higher-level game config (kept in TS for now)
exports.GAME_RULES = {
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
exports.CONSUMPTION = {
    foodPerAdult: 1,
    foodPerChild: 0.6,
    waterPerPerson: 1,
};
exports.REPRODUCTION = {
    fertileAgeMin: 18,
    fertileAgeMax: 40,
    baseDailyChance: 0.0008,
    foodGate: 80,
};
exports.MORTALITY = {
    oldAgeStart: 60,
    oldAgeDailyDeathChance: 0.01 * 0.6,
    diseaseBase: 0.002,
    diseaseLowWaterPenalty: 0.01,
    diseaseLowMoralePenalty: 0.005,
};
exports.NAMES_SEED = 'day-one-names';
