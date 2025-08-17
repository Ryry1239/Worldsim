"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tick = exports.controlledBirths = exports.softenMorale = exports.autoReassignWorkers = exports.applyStorageCapsAndMaybeUpgrade = exports.resourceCaps = exports.applyResourceCaps = exports.settlementTier = exports.computeDailyNeeds = void 0;
const rules_1 = require("@data/rules");
const stabilization_1 = require("./stabilization");
const rules_2 = require("@data/rules");
// Base caps for a ~60 pop village. Tune as you like.
const BASE_CAPS = {
    food: 200,
    water: 150,
    wood: 150,
    hides: 50,
    ore: 50,
};
// ---------- helpers ----------
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const count = (arr, pred) => arr.reduce((n, x) => n + (pred(x) ? 1 : 0), 0);
// Pick roles by name but don’t create any new role strings
const FARM_ROLES = new Set(['farmer', 'herder', 'hunter', 'fisher']);
const WATER_ROLES = new Set(['laborer']); // adjust if you have a dedicated water role
const WOOD_ROLES = new Set(['laborer', 'carpenter']);
// Helper to count population safely
function getPop(v) {
    return Object.values(v.people).length;
}
// ---------- daily needs ----------
function computeDailyNeeds(v) {
    let foodNeed = 0;
    let waterNeed = 0;
    for (const p of Object.values(v.people)) {
        const person = p;
        const isChild = person.role === 'child' || person.age < 14;
        foodNeed += isChild ? rules_1.CONSUMPTION.foodPerChild : rules_1.CONSUMPTION.foodPerAdult;
        waterNeed += rules_1.CONSUMPTION.waterPerPerson;
    }
    return { foodNeed, waterNeed };
}
exports.computeDailyNeeds = computeDailyNeeds;
/**
 * Returns the current settlement tier based on simple rules:
 * - 'small_town' if pop > 60 AND the core resources are at or above their village caps
 * - otherwise 'village'
 */
function settlementTier(v) {
    const pop = Math.max(1, getPop(v));
    const atVillageCaps = (v.resources.food ?? 0) >= BASE_CAPS.food &&
        (v.resources.water ?? 0) >= BASE_CAPS.water &&
        (v.resources.wood ?? 0) >= BASE_CAPS.wood;
    return pop > 60 && atVillageCaps ? 'small_town' : 'village';
}
exports.settlementTier = settlementTier;
/**
 * Applies resource caps when the settlement is still a village.
 * Once it qualifies as a small town, caps are effectively lifted.
 */
function applyResourceCaps(world) {
    const v = world.village;
    const tier = (0, stabilization_1.settlementTier)(v);
    if (tier === 'small_town')
        return; // no caps once promoted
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
    if ('hides' in v.resources)
        v.resources.hides = Math.min(v.resources.hides ?? 0, caps.hides);
    if ('ore' in v.resources)
        v.resources.ore = Math.min(v.resources.ore ?? 0, caps.ore);
}
exports.applyResourceCaps = applyResourceCaps;
/**
 * Returns per-resource caps based on tier and population.
 * These scale with population so a larger settlement can store more.
 */
function resourceCaps(v) {
    const pop = Math.max(1, Object.keys(v.people).length);
    const tier = tierFor(v);
    const mult = tier === 'village'
        ? { food: 2.0, water: 3.0, wood: 1.6 } // days of buffer per person
        : { food: 3.0, water: 4.0, wood: 2.2 };
    return {
        foodMax: Math.round(mult.food * pop),
        waterMax: Math.round(mult.water * pop),
        woodMax: Math.round(mult.wood * pop),
    };
}
exports.resourceCaps = resourceCaps;
/**
 * Clamp resources to caps; if pop>60 and all stores are full,
 * upgrade to small town (one-time) and log it.
 */
function applyStorageCapsAndMaybeUpgrade(world) {
    const v = world.village;
    const pop = Object.keys(v.people).length;
    const { foodMax, waterMax, woodMax } = resourceCaps(v);
    // detect “all full” before clamping (for upgrade gate)
    const fullBefore = v.resources.food >= foodMax &&
        v.resources.water >= waterMax &&
        v.resources.wood >= woodMax;
    v.resources.food = clamp(v.resources.food, 0, foodMax);
    v.resources.water = clamp(v.resources.water, 0, waterMax);
    v.resources.wood = clamp(v.resources.wood, 0, woodMax);
    if (pop > 60 && fullBefore) {
        if (v.tier !== 'small_town') {
            v.tier = 'small_town';
            world.log.push({
                day: world.day,
                type: 'festival',
                summary: `${v.name} has grown into a small town! Storehouses expanded and logistics improved.`,
                actors: [],
            });
        }
    }
}
exports.applyStorageCapsAndMaybeUpgrade = applyStorageCapsAndMaybeUpgrade;
// ---------- soft worker auto-reassignment ----------
function autoReassignWorkers(world) {
    const v = world.village;
    v.population = v.population ?? Object.keys(v.people).length;
    const { foodNeed, waterNeed } = computeDailyNeeds(v);
    const { foodMax, waterMax } = resourceCaps(v);
    const foodOk = v.resources.food >= 1.5 * foodNeed;
    const waterOk = v.resources.water >= 2.0 * waterNeed;
    let movedFood = 0;
    if (!foodOk)
        movedFood = reassign(world, toSet(FARM_ROLES), ['carpenter', 'laborer', 'trader'], 4);
    let movedWater = 0;
    if (!waterOk)
        movedWater = reassign(world, toSet(WATER_ROLES), ['carpenter', 'trader', 'hunter'], 2);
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
exports.autoReassignWorkers = autoReassignWorkers;
function toSet(names) {
    return names instanceof Set ? names : new Set(names);
}
function reassign(world, targetRoles, takeFrom, maxMoves) {
    if (maxMoves <= 0)
        return 0;
    const v = world.village;
    const canTake = Object.values(v.people)
        .map(p => p)
        .filter(p => takeFrom.includes(p.role))
        .slice(0, maxMoves);
    let moved = 0;
    for (const p of canTake) {
        const newRole = [...targetRoles][0];
        if (!newRole)
            break;
        p.role = newRole;
        moved++;
    }
    return moved;
}
function restore(world, preferredBackTo, maxMoves) {
    if (maxMoves <= 0)
        return 0;
    const v = world.village;
    const pool = Object.values(v.people)
        .map(p => p)
        .filter(p => FARM_ROLES.has(p.role) || WATER_ROLES.has(p.role))
        .slice(0, maxMoves);
    let moved = 0;
    for (const p of pool) {
        const newRole = preferredBackTo[0];
        if (!newRole)
            break;
        p.role = newRole;
        moved++;
    }
    return moved;
}
// ---------- morale softening ----------
function softenMorale(world) {
    const m = world.village.resources.morale;
    const pull = m > 0 ? -0.1 : 0.1;
    world.village.resources.morale = clamp(m + pull, -100, 100);
}
exports.softenMorale = softenMorale;
// ---------- surplus-gated births ----------
function controlledBirths(world) {
    const v = world.village;
    const { foodNeed, waterNeed } = computeDailyNeeds(v);
    const surplusToday = v.resources.food >= 1.6 * foodNeed && v.resources.water >= 2.2 * waterNeed;
    const key = '__surplusStreak';
    world[key] = world[key] ?? 0;
    world[key] = surplusToday ? world[key] + 1 : 0;
    if (world[key] >= 10) {
        const fertile = Object.values(v.people).filter((p) => p.age >= rules_1.REPRODUCTION.fertileAgeMin && p.age <= rules_1.REPRODUCTION.fertileAgeMax);
        if (fertile.length >= 2) {
            const chance = Math.min(rules_1.REPRODUCTION.baseDailyChance * (1 + 0.25 * (world[key] - 9)), 0.08);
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
                };
                world.log.push({ day: world.day, type: 'birth', summary: `A child was born in ${v.name}.`, actors: [id] });
            }
        }
    }
}
exports.controlledBirths = controlledBirths;
// Add or restore this function (anywhere above its call site)
function agingAndMortality(world) {
    const v = world.village;
    const survivors = {};
    for (const p of Object.values(v.people)) {
        p.age += 1 / 365;
        let die = false;
        if (p.age >= rules_2.MORTALITY.oldAgeStart && world.rng.float() < rules_2.MORTALITY.oldAgeDailyDeathChance)
            die = true;
        if (!die) {
            let dc = rules_2.MORTALITY.diseaseBase;
            if (v.resources.water < 10)
                dc += rules_2.MORTALITY.diseaseLowWaterPenalty * 0.5;
            if (v.resources.morale < -10)
                dc += rules_2.MORTALITY.diseaseLowMoralePenalty * 0.5;
            if (v.resources.food <= 0)
                dc += 0.004;
            if (v.resources.water <= 0)
                dc += 0.006;
            dc = Math.min(dc, 0.02);
            if (world.rng.float() < dc)
                die = true;
        }
        if (die) {
            world.murderLedger.deaths += 1;
            world.log.push({ day: world.day, type: 'natural_death', summary: `${p.name} died.`, actors: [p.id] });
        }
        else {
            survivors[p.id] = p;
        }
    }
    v.people = survivors;
}
// ---------- main tick ----------
function tick(world) {
    // pre-cap to keep resources bounded and enable tier checks
    (0, stabilization_1.applyResourceCaps)(world);
    // normal daily flow
    produceResources(world);
    consumeResources(world);
    agingAndMortality(world);
    // update village tier after all else
    world.village.tier = (0, stabilization_1.settlementTier)(world.village);
}
exports.tick = tick;
