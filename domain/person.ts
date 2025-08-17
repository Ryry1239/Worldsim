export type Sex = 'M' | 'F';

export type Role =
  | 'farmer' | 'herder' | 'hunter' | 'fisher'
  | 'blacksmith' | 'carpenter' | 'tanner' | 'seamstress' | 'potter' | 'brewer'
  | 'laborer' | 'guard' | 'cleric' | 'elder' | 'trader' | 'child';

export interface Stats { str: number; dex: number; con: number; int: number; wis: number; cha: number; }

export interface Person {
  id: string;
  name: string;
  sex: Sex;
  age: number;
  role: Role;
  alive: boolean;
  health: number;         // 0–100
  householdId: string;
  partnerId?: string;
  childrenIds: string[];
  stats: Stats;
}

import { PRNG } from '@core/prng';
import { makeName } from '@data/names';

/** Roll simple RPG-like stats using the project's PRNG. */
export function rollStats(rng: PRNG): Stats {
  const r = () => rng.int(3, 18);
  return { str: r(), dex: r(), con: r(), int: r(), wis: r(), cha: r() };
}

/**
 * Create a single Person.
 * idFn optional: (prefix, rng) => string
 */
export function createPerson(rng: PRNG, role: Role, age?: number, sex?: Sex, idFn?: (pfx: string, rng: PRNG) => string): Person {
  const s: Sex = sex ?? (rng.chance(0.5) ? 'M' : 'F');
  const a = age ?? rng.int(role === 'child' ? 2 : 16, role === 'elder' ? 70 : 55);
  const pid = idFn ? idFn('p', rng) : `p_${Math.floor(rng.float() * 1e9).toString(36)}`;
  const householdId = idFn ? idFn('h', rng) : `h_${Math.floor(rng.float() * 1e9).toString(36)}`;

  return {
    id: pid,
    name: makeName(s, (arr) => arr[rng.int(0, arr.length - 1)]),
    sex: s,
    age: a,
    role,
    alive: true,
    health: rng.int(60, 100),
    householdId,
    partnerId: undefined,
    childrenIds: [],
    stats: rollStats(rng),
  };
}

/**
 * Generate population maps from a role plan.
 * rolePlan: Partial<Record<Role, number>>
 */
export function generatePopulation(rng: PRNG, rolePlan: Partial<Record<Role, number>>, idFn?: (pfx: string, rng: PRNG) => string) {
  const people: Record<string, Person> = {};
  const households: Record<string, string[]> = {};
  let created = 0;

  for (const [roleKey, count] of Object.entries(rolePlan)) {
    const role = roleKey as Role;
    for (let i = 0; i < (count || 0); i++) {
      const p = createPerson(rng, role, undefined, undefined, idFn);
      people[p.id] = p;
      households[p.householdId] = households[p.householdId] || [];
      households[p.householdId].push(p.id);
      created++;
    }
  }

  return { people, households, created };
}