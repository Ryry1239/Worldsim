import type { Biome, PillarScores, Village } from '@domain/village';

export interface BiomeProfile {
  name: Biome;
  pillarBoosts: Partial<PillarScores>;   // affects event weights later
  resourceMultipliers: Partial<Village['resources']>; // daily prod multipliers
  startingResources: Partial<Village['resources']>;
}

export const BIOMES: Record<Biome, BiomeProfile> = {
  temperate_forest: {
    name: 'temperate_forest',
    pillarBoosts: { food: +1, water: +0, crafts: +0, defense: 0, trade: 0, shelter: +1, religion: 0, leisure: 0, governance: 0 },
    resourceMultipliers: { food: 1.0, wood: 1.2, water: 1.0, hides: 1.0 },
    startingResources: { food: 120, wood: 80, water: 100, hides: 10, ore: 0, morale: 10 },
  },
  grassland: {
    name: 'grassland',
    pillarBoosts: { food: +1, water: -1 },
    resourceMultipliers: { food: 1.2, wood: 0.6, water: 0.9, hides: 1.0 },
    startingResources: { food: 130, wood: 40, water: 80, hides: 8, ore: 0, morale: 8 },
  },
  taiga: {
    name: 'taiga',
    pillarBoosts: { food: -1, defense: +1 },
    resourceMultipliers: { food: 0.8, wood: 1.4, water: 1.0, hides: 1.1 },
    startingResources: { food: 90, wood: 110, water: 110, hides: 12, ore: 0, morale: 5 },
  },
  coast: {
    name: 'coast',
    pillarBoosts: { trade: +1, food: +0, water: +0 },
    resourceMultipliers: { food: 1.1, wood: 0.8, water: 1.1 },
    startingResources: { food: 125, wood: 60, water: 120, hides: 6, ore: 0, morale: 12 },
  },
  hills: {
    name: 'hills',
    pillarBoosts: { defense: +1, crafts: +1 },
    resourceMultipliers: { ore: 0.5, wood: 0.9 },
    startingResources: { food: 110, wood: 70, water: 90, hides: 9, ore: 2, morale: 9 },
  },
};

export function basePillars(biome: Biome): PillarScores {
  const b = BIOMES[biome].pillarBoosts;
  const base: PillarScores = { food:2, water:2, shelter:2, defense:1, crafts:1, trade:1, religion:1, leisure:1, governance:2 };
  for (const k in b) (base as any)[k] += (b as any)[k];
  return base;
}