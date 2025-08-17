import type { Person } from './person';

export type Biome = 'temperate_forest' | 'grassland' | 'taiga' | 'coast' | 'hills';

export type Pillar =
  | 'food' | 'water' | 'shelter' | 'defense' | 'crafts'
  | 'trade' | 'religion' | 'leisure' | 'governance';

export type PillarScores = Record<Pillar, number>;

export interface Resources { food: number; wood: number; water: number; hides: number; ore: number; morale: number; }

export interface Building {
  id: string;
  kind: 'cottage' | 'longhouse' | 'watchtower' | 'palisade' | 'shrine' | 'forge' | 'carpenter' | 'tannery' | 'brewery' | 'well';
  hp: number;
}

export interface Village {
  id: string;
  name: string;
  biome: Biome;
  pillars: PillarScores;
  people: Record<string, Person>;
  households: Record<string, string[]>;
  buildings: Record<string, Building>;
  resources: Resources;
}

import { PRNG } from '@core/prng';
import { BIOMES, basePillars } from '@data/biomes';
import { starterBuildings } from '@data/buildings';
import { scaledRolePlan } from '@data/roles';
import { createPerson, generatePopulation } from '@domain/person';

/**
 * Options for creating a starter village.
 * - idFn optional for deterministic IDs: (prefix, rng) => string
 * - personFactory optional: (rng, plan, idFn) => { people, households, created }
 */
export interface CreateVillageOptions {
  rng: PRNG;
  name?: string;
  biome?: Biome;
  size?: number;
  idFn?: (pfx: string, rng: PRNG) => string;
  personFactory?: (rng: PRNG, plan: Partial<Record<string, number>>, idFn?: (pfx: string, rng: PRNG) => string) => { people: Record<string, Person>, households: Record<string, string[]>, created: number };
}

export function createVillage(opts: CreateVillageOptions): Village {
  const rng = opts.rng;
  if (!rng) throw new Error('createVillage requires rng');

  const name = opts.name ?? 'Greenbrook';
  const biome = opts.biome ?? 'temperate_forest';
  const size = opts.size ?? 60;
  const idFn = opts.idFn;
  const personFactory = opts.personFactory ?? ((r, plan, i) => generatePopulation(r, plan as any, i));

  // build role plan and ensure critical roles
  const plan = scaledRolePlan(size);
  for (const role of ['elder','cleric','blacksmith'] as (keyof typeof plan)[]) {
    if (!plan[role] || plan[role]! < 1) plan[role] = 1;
  }

  // generate people
  const { people, households, created } = personFactory(rng, plan as any, idFn);
  let total = created;

  // top up with laborers if needed
  while (total < size) {
    const p = createPerson(rng, 'laborer', undefined, undefined, idFn);
    people[p.id] = p;
    households[p.householdId] = households[p.householdId] || [];
    households[p.householdId].push(p.id);
    total++;
  }

  // buildings & resources
  const buildings = starterBuildings();
  const profile = BIOMES[biome];

  const vid = idFn ? idFn('v', rng) : `v_${Math.floor(rng.float() * 1e9).toString(36)}`;
  const pillars = basePillars(biome);

  const resources: Resources = {
    food: profile.startingResources.food ?? 100,
    wood: profile.startingResources.wood ?? 50,
    water: profile.startingResources.water ?? 80,
    hides: profile.startingResources.hides ?? 0,
    ore: profile.startingResources.ore ?? 0,
    morale: profile.startingResources.morale ?? 10,
  };

  return {
    id: vid,
    name,
    biome,
    pillars,
    people,
    households,
    buildings,
    resources,
  };
}