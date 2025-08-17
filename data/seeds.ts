import { PRNG } from '@core/prng';
import { makeName } from './names';
import { ROLE_QUOTAS, scaledRolePlan } from './roles';
import { BIOMES, basePillars } from './biomes';
import type { Village, Building } from '@domain/village';
import type { Person, Role, Sex, Stats } from '@domain/person';

const M_IDS = new Set<string>();
const id = (pfx: string, rng: PRNG) => {
  let v = `${pfx}_${Math.floor(rng.float() * 1e9).toString(36)}`;
  while (M_IDS.has(v)) v = `${pfx}_${Math.floor(rng.float() * 1e9).toString(36)}`;
  M_IDS.add(v);
  return v;
};

const rollStats = (rng: PRNG): Stats => {
  const r = () => rng.int(3, 18);
  return { str:r(), dex:r(), con:r(), int:r(), wis:r(), cha:r() };
};

function createPerson(rng: PRNG, role: Role, age?: number, sex?: Sex): Person {
  const s: Sex = sex ?? (rng.chance(0.5) ? 'M' : 'F');
  const a = age ?? rng.int(role === 'child' ? 2 : 16, role === 'elder' ? 70 : 55);
  const pid = id('p', rng);
  const householdId = id('h', rng);
  return {
    id: pid,
    name: makeName(s, (arr) => arr[rng.int(0, arr.length - 1)]),
    sex: s,
    age: a,
    role,
    alive: true,
    health: rng.int(60, 100),
    householdId,
    childrenIds: [],
    stats: rollStats(rng),
  };
}

export interface SeedOptions {
  seed?: string;
  size?: number;
  biome?: Village['biome'];
  name?: string;
}

export function seedVillage(opts: SeedOptions = {}): { village: Village; rng: PRNG } {
  const seed = opts.seed ?? 'day-one';
  const size = opts.size ?? 60;
  const biome = opts.biome ?? 'temperate_forest';
  const name = opts.name ?? 'Greenbrook';
  const rng = new PRNG(seed);

  const people: Record<string, Person> = {};
  const households: Record<string, string[]> = {};

  const plan = scaledRolePlan(size);
  // ensure critical roles exist
  for (const role of ['elder','cleric','blacksmith'] as Role[]) {
    if (!plan[role] || plan[role]! < 1) plan[role] = 1;
  }

  let created = 0;
  for (const [role, count] of Object.entries(plan)) {
    for (let i = 0; i < (count || 0); i++) {
      const p = createPerson(rng, role as Role);
      people[p.id] = p;
      households[p.householdId] = [p.id];
      created++;
    }
  }
  while (created < size) {
    const p = createPerson(rng, 'laborer');
    people[p.id] = p; households[p.householdId] = [p.id]; created++;
  }

  const buildings: Record<string, Building> = {};
  const mkB = (kind: Building['kind']) => {
    const b = { id: id('b', rng), kind, hp: 100 } as Building;
    buildings[b.id] = b;
  };
  ['longhouse','forge','shrine','well','watchtower'].forEach(k => mkB(k as Building['kind']));

  const profile = BIOMES[biome];

  const village: Village = {
    id: id('v', rng),
    name, biome,
    pillars: basePillars(biome),
    people,
    households,
    buildings,
    resources: {
      food: profile.startingResources.food ?? 100,
      wood: profile.startingResources.wood ?? 50,
      water: profile.startingResources.water ?? 80,
      hides: profile.startingResources.hides ?? 0,
      ore: profile.startingResources.ore ?? 0,
      morale: profile.startingResources.morale ?? 10,
    }
  };

  return { village, rng };
}