"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tick = void 0;
const rules_1 = require("@data/rules");
const yields_1 = require("@data/yields");
const stabilization_1 = require("@sim/stabilization");
// --- helpers ----------------------------------------------------
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function hasBuilding(v, kind) {
    return Object.values(v.buildings).some((b) => b.kind === kind);
}
function produceResources(world) {
    const v = world.village;
    const mult = yields_1.BIOME_RESOURCE_MULT[v.biome] || { food: 1, wood: 1, water: 1 };
    let food = 0;
    let wood = 0;
    let water = 0;
    // Role-driven yields
    for (const p of Object.values(v.people)) {
        if (p.role === 'child')
            continue;
        const role = p.role;
        const base = yields_1.ROLE_YIELDS[role] ?? 0;
        if (['farmer', 'herder', 'hunter', 'fisher', 'trader'].includes(role))
            food += base;
        if (['laborer', 'carpenter'].includes(role))
            wood += base;
    }
    // Emergency foraging if stores are very low
    if (v.resources.food < 30) {
        const pop = Object.keys(v.people).length;
        const forage = 0.25 * pop;
        food += forage;
        world.log.push({
            day: world.day,
            type: 'forage',
            summary: `Foraged +${forage.toFixed(1)} food from the wilds.`,
            actors: []
        });
    }
    // --- Water production (population-scaled well fallback) ---
    const pop = Object.keys(v.people).length;
    const hasWell = Object.values(v.buildings).some(b => b.kind === 'well');
    if (hasWell) {
        // per-capita water from the well (tuned to be steadier)
        water += 0.9 * pop;
    }
    else {
        // no well: laborers haul water
        const haulers = Object.values(v.people).filter((p) => p.role === 'laborer').length;
        water += 0.4 * haulers;
    }
    // Building bonuses (flat per day)
    for (const b of Object.values(v.buildings)) {
        const bonus = yields_1.BUILDING_BONUS[b.kind];
        if (!bonus)
            continue;
        if (bonus.food)
            food += bonus.food;
        if (bonus.wood)
            wood += bonus.wood;
        if (bonus.water)
            water += bonus.water;
    }
    // Apply biome multipliers
    food *= mult.food ?? 1;
    wood *= mult.wood ?? 1;
    water *= mult.water ?? 1;
    v.resources.food += food;
    v.resources.wood += wood;
    v.resources.water += water;
    if (food + wood + water > 0) {
        world.log.push({
            day: world.day,
            type: 'harvest',
            summary: `Production: +${food.toFixed(1)} food, +${wood.toFixed(1)} wood, +${water.toFixed(1)} water.`,
            actors: [],
        });
    }
}
function consumeResources(world) {
    const v = world.village;
    const people = Object.values(v.people);
    let foodNeed = 0;
    let waterNeed = 0;
    for (const p of people) {
        const isChild = p.role === 'child' || p.age < 14;
        foodNeed += isChild ? rules_1.CONSUMPTION.foodPerChild : rules_1.CONSUMPTION.foodPerAdult;
        waterNeed += rules_1.CONSUMPTION.waterPerPerson;
    }
    // Ration if short on either resource
    const foodScale = v.resources.food > 0 ? Math.min(1, v.resources.food / foodNeed) : 0;
    const waterScale = v.resources.water > 0 ? Math.min(1, v.resources.water / waterNeed) : 0;
    const scale = Math.min(foodScale, waterScale); // worst case drives ration level
    const foodConsumed = foodNeed * (scale || (foodScale || waterScale));
    const waterConsumed = waterNeed * (scale || (foodScale || waterScale));
    v.resources.food = Math.max(0, v.resources.food - foodConsumed);
    v.resources.water = Math.max(0, v.resources.water - waterConsumed);
    if (scale < 1) {
        const severity = (1 - scale); // 0..1
        v.resources.morale = clamp(v.resources.morale - (1 + 2 * severity), -100, 100);
        world.log.push({
            day: world.day,
            type: 'rationing',
            summary: `Rationing in effect (${Math.round(scale * 100)}% of normal).`,
            actors: []
        });
    }
}
// --- dynamic caps & milestone -------------------------------------------
function getResourceCapsFor(v, world) {
    const pop = Object.keys(v.people).length;
    // base per-person capacities (tunable)
    const caps = {
        food: 2 * pop,
        water: 3 * pop,
        wood: 1 * pop,
        hides: Math.max(120, 0.5 * pop),
        ore: Math.max(120, 0.5 * pop),
    };
    // boost caps if already promoted
    const milestones = world.milestones ?? {};
    if (milestones.smallTown) {
        caps.food *= 1.5;
        caps.water *= 1.5;
        caps.wood *= 1.5;
        caps.hides *= 1.2;
        caps.ore *= 1.2;
    }
    return caps;
}
function applyResourceCapsAndMilestone(world) {
    var _a;
    const v = world.village;
    const pop = Object.keys(v.people).length;
    const caps = getResourceCapsFor(v, world);
    // cap storage to avoid runaway fixed ceilings
    v.resources.food = Math.min(v.resources.food, caps.food);
    v.resources.water = Math.min(v.resources.water, caps.water);
    v.resources.wood = Math.min(v.resources.wood, caps.wood);
    v.resources.hides = Math.min(v.resources.hides, caps.hides);
    v.resources.ore = Math.min(v.resources.ore, caps.ore);
    // promotion: require pop threshold + all resources at cap
    const atOrAboveCaps = v.resources.food >= caps.food &&
        v.resources.water >= caps.water &&
        v.resources.wood >= caps.wood &&
        v.resources.hides >= caps.hides &&
        v.resources.ore >= caps.ore;
    const milestones = ((_a = world).milestones ?? (_a.milestones = {}));
    if (pop > 60 && atOrAboveCaps && !milestones.smallTown) {
        milestones.smallTown = true;
        world.log.push({
            day: world.day,
            type: 'festival',
            summary: `${v.name} has grown into a Small Town! Population ${pop} with stockpiles at capacity.`,
            actors: [],
        });
    }
}
// --- balanced reallocation ----------------------------------------------
function rebalanceForFoodAndWater(world) {
    const v = world.village;
    const people = Object.values(v.people);
    // compute daily needs
    let foodNeed = 0, waterNeed = 0;
    for (const p of people) {
        const isChild = p.role === 'child' || p.age < 14;
        foodNeed += isChild ? rules_1.CONSUMPTION.foodPerChild : rules_1.CONSUMPTION.foodPerAdult;
        waterNeed += rules_1.CONSUMPTION.waterPerPerson;
    }
    // quick production estimate
    const counts = (role) => people.filter(p => p.role === role).length;
    const farmers = counts('farmer');
    const herders = counts('herder');
    const hunters = counts('hunter');
    const fishers = counts('fisher');
    const laborers = counts('laborer');
    const estimatedFood = farmers * (yields_1.ROLE_YIELDS.farmer ?? 1) +
        herders * (yields_1.ROLE_YIELDS.herder ?? 0.5) +
        hunters * (yields_1.ROLE_YIELDS.hunter ?? 0.5) +
        fishers * (yields_1.ROLE_YIELDS.fisher ?? 0.5);
    // If food supply < 1.5x need, move workers to farming
    const foodScale = v.resources.food / Math.max(1, foodNeed);
    if (foodScale < 1.5) {
        const perFarmer = yields_1.ROLE_YIELDS.farmer || 1;
        const gap = Math.max(0, (1.5 * foodNeed) - v.resources.food);
        const neededFarmers = Math.ceil(Math.max(0, gap) / perFarmer);
        const candidates = people.filter(p => ['laborer', 'trader', 'carpenter', 'guard', 'cleric'].includes(p.role)
            && p.age >= 14);
        let moved = 0;
        for (const p of candidates) {
            p.role = 'farmer';
            moved++;
            if (moved >= neededFarmers)
                break;
        }
        if (moved > 0) {
            world.log.push({ day: world.day, type: 'trade', summary: `Reassigned ${moved} workers to farming.`, actors: [] });
        }
    }
    // If water supply < 2x need, move some to hauling (laborer)
    const waterScale = v.resources.water / Math.max(1, waterNeed);
    if (waterScale < 2) {
        const gap = Math.max(0, (2 * waterNeed) - v.resources.water);
        const perHauler = 0.3; // matches produceResources hauler yield
        const neededHaulers = Math.ceil(gap / Math.max(0.1, perHauler));
        const candidates = people.filter(p => ['trader', 'carpenter', 'guard', 'cleric'].includes(p.role)
            && p.age >= 14);
        let moved = 0;
        for (const p of candidates) {
            p.role = 'laborer';
            moved++;
            if (moved >= neededHaulers)
                break;
        }
        if (moved > 0) {
            world.log.push({ day: world.day, type: 'trade', summary: `Reassigned ${moved} workers to water hauling.`, actors: [] });
        }
    }
}
// --- morale buffer & consecutive-good-days for births -------------------
function moraleAdjust(world) {
    var _a;
    const v = world.village;
    // base building morale
    let moraleDelta = 0;
    for (const b of Object.values(v.buildings)) {
        const bump = yields_1.MORALE_BONUS[b.kind];
        if (bump)
            moraleDelta += bump;
    }
    // compute today's needs to decide rationing state
    const people = Object.values(v.people);
    let foodNeed = 0, waterNeed = 0;
    for (const p of people) {
        const isChild = p.role === 'child' || p.age < 14;
        foodNeed += isChild ? rules_1.CONSUMPTION.foodPerChild : rules_1.CONSUMPTION.foodPerAdult;
        waterNeed += rules_1.CONSUMPTION.waterPerPerson;
    }
    const rationing = v.resources.food < foodNeed || v.resources.water < waterNeed;
    // gentler morale changes: floor effect prevents dive
    if (rationing)
        moraleDelta -= 0.5;
    else
        moraleDelta += 0.2;
    v.resources.morale = clamp(v.resources.morale + moraleDelta, -100, 100);
    // track consecutive good days for extra births
    const milestones = ((_a = world).milestones ?? (_a.milestones = {}));
    milestones.goodResourceDays = (milestones.goodResourceDays ?? 0) + (rationing ? -milestones.goodResourceDays : 1);
    if (milestones.goodResourceDays < 0)
        milestones.goodResourceDays = 0;
}
// --- augment reproduction: occasional extra births when sustained surplus --
function reproduction(world) {
    var _a;
    const v = world.village;
    const { rng } = world;
    // existing reproduction logic
    const fertile = Object.values(v.people).filter(p => p.age >= rules_1.REPRODUCTION.fertileAgeMin && p.age <= rules_1.REPRODUCTION.fertileAgeMax);
    if (fertile.length >= 2 && v.resources.food > rules_1.REPRODUCTION.foodGate && rng.float() < rules_1.REPRODUCTION.baseDailyChance) {
        const id = `p_${Math.floor(rng.float() * 1e9).toString(36)}`;
        v.people[id] = { id, name: `Child ${id.slice(-4)}`, sex: 'M', age: 0, role: 'child', alive: true, health: 100 };
        world.log.push({ day: world.day, type: 'birth', summary: `A child was born in ${v.name}.`, actors: [id] });
    }
    // extra birth chance if sustained surplus for 10 days and population below tier cap
    const milestones = ((_a = world).milestones ?? (_a.milestones = {}));
    const goodDays = milestones.goodResourceDays ?? 0;
    // recompute needs for thresholds
    const people = Object.values(v.people);
    let foodNeed = 0, waterNeed = 0;
    for (const p of people) {
        const isChild = p.role === 'child' || p.age < 14;
        foodNeed += isChild ? rules_1.CONSUMPTION.foodPerChild : rules_1.CONSUMPTION.foodPerAdult;
        waterNeed += rules_1.CONSUMPTION.waterPerPerson;
    }
    if (goodDays >= 10 && v.resources.food >= 1.5 * foodNeed && v.resources.water >= 1.5 * waterNeed) {
        // small chance to add an extra child
        if (rng.float() < 0.05) {
            const id = `p_${Math.floor(rng.float() * 1e9).toString(36)}`;
            v.people[id] = { id, name: `Child ${id.slice(-4)}`, sex: 'M', age: 0, role: 'child', alive: true, health: 100 };
            world.log.push({ day: world.day, type: 'birth', summary: `A joyous birth (bonus) in ${v.name}.`, actors: [id] });
            milestones.goodResourceDays = 0; // reset after triggering
        }
    }
}
// --- public API -------------------------------------------------
function tick(world) {
    // 0) Pre-cap to keep resources bounded and allow tier checks
    (0, stabilization_1.applyStorageCapsAndMaybeUpgrade)(world);
    // 1) Production
    produceResources(world);
    // 2) Consumption
    consumeResources(world);
    // 3) Morale adjustments (existing function)
    moraleAdjust(world);
    // 4) Let worker AI react after production/consumption
    (0, stabilization_1.autoReassignWorkers)(world);
    // 5) Age & mortality
    agingAndMortality(world);
    // 6) Controlled births (surplus-gated)
    (0, stabilization_1.controlledBirths)(world);
    // 7) Softly nudge morale toward center
    (0, stabilization_1.softenMorale)(world);
    // 8) Final caps & milestone check (post-updates)
    (0, stabilization_1.applyStorageCapsAndMaybeUpgrade)(world);
    // advance day
    world.day += 1;
}
exports.tick = tick;
