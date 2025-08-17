// Per-day base yields per role. Keep numbers modest; tuned for current consumption.
export const ROLE_YIELDS = {
  farmer: 1.2,     // food
  herder: 0.5,     // food
  hunter: 0.6,     // food
  fisher: 0.6,     // food
  brewer: 0.0,
  blacksmith: 0.0,
  carpenter: 0.1,  // wood trickle
  tanner: 0.0,
  potter: 0.0,
  seamstress: 0.0,
  laborer: 0.2,    // wood gather
  guard: 0.0,
  cleric: 0.0,
  elder: 0.0,
  trader: 0.2      // small food proxy
} as const;

export type YieldKinds = 'food' | 'wood' | 'water';

export const BUILDING_BONUS = {
  well:      { water: 12 },
  longhouse: {},
  forge:     {},
  shrine:    {},
  watchtower:{},
  carpenter: { wood: 1 },
  tannery:   {},
  brewery:   {}
} as const;

export const MORALE_BONUS = {
  longhouse: +0.3,
  shrine:    +0.2,
  brewery:   +0.2
} as const;

export const BIOME_RESOURCE_MULT = {
  temperate_forest: { food: 1.0, wood: 1.2, water: 1.0 },
  grassland:        { food: 1.2, wood: 0.6, water: 0.9 },
  taiga:            { food: 0.8, wood: 1.4, water: 1.0 },
  coast:            { food: 1.1, wood: 0.8, water: 1.1 },
  hills:            { food: 1.0, wood: 0.9, water: 0.95 }
} as const;