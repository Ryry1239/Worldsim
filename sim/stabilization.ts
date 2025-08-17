import { CONSUMPTION, REPRODUCTION } from '@data/rules';
import { applyResourceCaps, settlementTier } from './stabilization';
import { MORTALITY } from '@data/rules';
import type { WorldState } from '@sim/world';
import type { Village } from '@domain/village';
import type { Person } from '@domain/person';

// Base caps for a ~60 pop village. Tune as you like.
const BASE_CAPS = {
  food: 200,
  water: 150,
  wood: 150,
  hides: 50,
  ore: 50,
};

// ---------- helpers ----------
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const count = <T>(arr: T[], pred: (x: T) => boolean) => arr.reduce((n, x) => n + (pred(x) ? 1 : 0), 0);

// Pick roles by name but don’t create any new role strings
const FARM_ROLES = new Set(['farmer', 'herder', 'hunter', 'fisher']);
const WATER_ROLES = new Set(['laborer']); // adjust if you have a dedicated water role
const WOOD_ROLES = new Set(['laborer', 'carpenter']);

// Helper to count population safely
function getPop(v: Village): number {
  return Object.values(v.people as Record<string, Person>).length;
}

// ---------- daily needs ----------
export function computeDailyNeeds(v: Village) {
  let foodNeed = 0;
  let waterNeed = 0;

  for (const p of Object.values(v.people)) {
    const person = p as Person;
    const isChild = person.role === 'child' || person.age < 14;
    foodNeed += isChild ? CONSUMPTION.foodPerChild : CONSUMPTION.foodPerAdult;
    waterNeed += CONSUMPTION.waterPerPerson;
  }
  return { foodNeed, waterNeed };
}

/**
 * Returns the current settlement tier based on simple rules:
 * - 'small_town' if pop > 60 AND the core resources are at or above their village caps
 * - otherwise 'village'
 */
export function settlementTier(v: Village): 'village' | 'small_town' {
  const pop = Math.max(1, getPop(v));
  const atVillageCaps =
    (v.resources.food ?? 0) >= BASE_CAPS.food &&
    (v.resources.water ?? 0) >= BASE_CAPS.water &&
    (v.resources.wood ?? 0) >= BASE_CAPS.wood;

  return pop > 60 && atVillageCaps ? 'small_town' : 'village';
}

/**
 * Applies resource caps when the settlement is still a village.
 * Once it qualifies as a small town, caps are effectively lifted.
 */
export function applyResourceCaps(world: WorldState): void {
  const v = world.village;
  const tier = settlementTier(v);

  if (tier === 'small_town') return; // no caps once promoted

  // Scale caps with population up to 60 pop (then hold steady)
  const pop = Math.min(60, Math.max(1, getPop(v)));
  const scale = pop / 60;

  const caps = {
    food: Math.round(BASE_CAPS.food * scale),
    water: Math.round(BASE_CAPS.water * scale),
    wood: Math.round(BASE_CAPS.wood * scale),
    hides: Math.round(BASE_CAPS.hides * scale),
    ore: Math.round(BASE_CAPS.ore * scale),
  };

  // Clamp resources to caps
  v.resources.food = Math.min(v.resources.food ?? 0, caps.food);
  v.resources.water = Math.min(v.resources.water ?? 0, caps.water);
  v.resources.wood = Math.min(v.resources.wood ?? 0, caps.wood);
  if ('hides' in v.resources) v.resources.hides = Math.min(v.resources.hides ?? 0, caps.hides);
  if ('ore' in v.resources) v.resources.ore = Math.min(v.resources.ore ?? 0, caps.ore);
}

/**
 * Returns per-resource caps based on tier and population.
 * These scale with population so a larger settlement can store more.
 */
export function resourceCaps(v: Village) {
  const pop = Math.max(1, Object.keys(v.people).length);
  const tier = tierFor(v);

  const mult =
    tier === 'village'
      ? { food: 2.0, water: 3.0, wood: 1.6 }   // days of buffer per person
      : { food: 3.0, water: 4.0, wood: 2.2 };

  return {
    foodMax: Math.round(mult.food * pop),
    waterMax: Math.round(mult.water * pop),
    woodMax: Math.round(mult.wood * pop),
  };
}

/**
 * Clamp resources to caps; if pop>60 and all stores are full,
 * upgrade to small town (one-time) and log it.
 */
export function applyStorageCapsAndMaybeUpgrade(world: WorldState) {
  const v = world.village;
  const pop = Object.keys(v.people).length;

  const { foodMax, waterMax, woodMax } = resourceCaps(v);

  // detect “all full” before clamping (for upgrade gate)
  const fullBefore =
    v.resources.food >= foodMax &&
    v.resources.water >= waterMax &&
    v.resources.wood >= woodMax;

  v.resources.food = clamp(v.resources.food, 0, foodMax);
  v.resources.water = clamp(v.resources.water, 0, waterMax);
  v.resources.wood = clamp(v.resources.wood, 0, woodMax);

  if (pop > 60 && fullBefore) {
    if ((v as any).tier !== 'small_town') {
      (v as any).tier = 'small_town';
      world.log.push({
        day: world.day,
        type: 'festival',
        summary: `${v.name} has grown into a small town! Storehouses expanded and logistics improved.`,
        actors: [],
      });
    }
  }
}

// ---------- soft worker auto-reassignment ----------
export function autoReassignWorkers(world: WorldState) {
  const v = world.village;
  (v as any).population = (v as any).population ?? Object.keys(v.people).length;

  const { foodNeed, waterNeed } = computeDailyNeeds(v);
  const { foodMax, waterMax } = resourceCaps(v);

  const foodOk = v.resources.food >= 1.5 * foodNeed;
  const waterOk = v.resources.water >= 2.0 * waterNeed;

  let movedFood = 0;
  if (!foodOk) movedFood = reassign(world, toSet(FARM_ROLES), ['carpenter', 'laborer', 'trader'], 4);

  let movedWater = 0;
  if (!waterOk) movedWater = reassign(world, toSet(WATER_ROLES), ['carpenter', 'trader', 'hunter'], 2);

  if (movedFood + movedWater > 0) {
    world.log.push({
      day: world.day,
      type: 'trade',
      summary: `Reassigned ${movedFood} to food work and ${movedWater} to water hauling for stability.`,
      actors: [],
    });
  }

  const nearFullFood = v.resources.food >= 0.9 * foodMax;
  const nearFullWater = v.resources.water >= 0.9 * waterMax;
  if (nearFullFood && nearFullWater) {
    const restored = restore(world, ['trader', 'carpenter'], 2);
    if (restored > 0) {
      world.log.push({
        day: world.day,
        type: 'trade',
        summary: `Released ${restored} workers back to crafts/trade (stores near capacity).`,
        actors: [],
      });
    }
  }
}

function toSet(names: Set<string> | string[]): Set<string> {
  return names instanceof Set ? names : new Set(names);
}

function reassign(world: WorldState, targetRoles: Set<string>, takeFrom: string[], maxMoves: number): number {
  if (maxMoves <= 0) return 0;
  const v = world.village;

  const canTake = Object.values(v.people)
    .map(p => p as Person)
    .filter(p => takeFrom.includes(p.role))
    .slice(0, maxMoves);

  let moved = 0;
  for (const p of canTake) {
    const newRole = [...targetRoles][0];
    if (!newRole) break;
    p.role = newRole as any;
    moved++;
  }
  return moved;
}

function restore(world: WorldState, preferredBackTo: string[], maxMoves: number): number {
  if (maxMoves <= 0) return 0;
  const v = world.village;

  const pool = Object.values(v.people)
    .map(p => p as Person)
    .filter(p => FARM_ROLES.has(p.role) || WATER_ROLES.has(p.role))
    .slice(0, maxMoves);

  let moved = 0;
  for (const p of pool) {
    const newRole = preferredBackTo[0];
    if (!newRole) break;
    p.role = newRole as any;
    moved++;
  }
  return moved;
}

// ---------- morale softening ----------
export function softenMorale(world: WorldState) {
  const m = world.village.resources.morale;
  const pull = m > 0 ? -0.1 : 0.1;
  world.village.resources.morale = clamp(m + pull, -100, 100);
}

// ---------- surplus-gated births ----------
export function controlledBirths(world: WorldState) {
  const v = world.village;
  const { foodNeed, waterNeed } = computeDailyNeeds(v);

  const surplusToday = v.resources.food >= 1.6 * foodNeed && v.resources.water >= 2.2 * waterNeed;
  const key = '__surplusStreak';
  (world as any)[key] = (world as any)[key] ?? 0;
  (world as any)[key] = surplusToday ? (world as any)[key] + 1 : 0;

  if ((world as any)[key] >= 10) {
    const fertile = Object.values(v.people).filter(
      (p) => (p as Person).age >= REPRODUCTION.fertileAgeMin && (p as Person).age <= REPRODUCTION.fertileAgeMax
    );
    if (fertile.length >= 2) {
      const chance = Math.min(REPRODUCTION.baseDailyChance * (1 + 0.25 * ((world as any)[key] - 9)), 0.08);
      if (world.rng.float() < chance) {
        const id = `p_${Math.floor(world.rng.float() * 1e9).toString(36)}`;
        v.people[id] = {
          id,
          name: `Child ${id.slice(-4)}`,
          sex: world.rng.float() < 0.5 ? 'M' : 'F',
          age: 0,
          role: 'child',
          alive: true,
          health: 100,
        } as Person;
        world.log.push({ day: world.day, type: 'birth', summary: `A child was born in ${v.name}.`, actors: [id] });
      }
    }
  }
}

// Add or restore this function (anywhere above its call site)
function agingAndMortality(world: WorldState) {
  const v = world.village;
  const survivors: Record<string, Person> = {};
  for (const p of Object.values(v.people)) {
    p.age += 1 / 365;

    let die = false;
    if (p.age >= MORTALITY.oldAgeStart && world.rng.float() < MORTALITY.oldAgeDailyDeathChance) die = true;

    if (!die) {
      let dc = MORTALITY.diseaseBase;
      if (v.resources.water < 10) dc += MORTALITY.diseaseLowWaterPenalty * 0.5;
      if (v.resources.morale < -10) dc += MORTALITY.diseaseLowMoralePenalty * 0.5;
      if (v.resources.food <= 0) dc += 0.004;
      if (v.resources.water <= 0) dc += 0.006;
      dc = Math.min(dc, 0.02);
      if (world.rng.float() < dc) die = true;
    }

    if (die) {
      world.murderLedger.deaths += 1;
      world.log.push({ day: world.day, type: 'natural_death', summary: `${p.name} died.`, actors: [p.id] });
    } else {
      survivors[p.id] = p;
    }
  }
  v.people = survivors;
}

// ---------- main tick ----------
export function tick(world: WorldState): void {
  // pre-cap to keep resources bounded and enable tier checks
  applyResourceCaps(world);

  // normal daily flow
  produceResources(world);
  consumeResources(world);

  agingAndMortality(world);

  // update village tier after all else
  (world.village as any).tier = settlementTier(world.village);
}