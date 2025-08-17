"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedVillage = void 0;
const prng_1 = require("@core/prng");
const names_1 = require("./names");
const roles_1 = require("./roles");
const biomes_1 = require("./biomes");
const M_IDS = new Set();
const id = (pfx, rng) => {
    let v = `${pfx}_${Math.floor(rng.float() * 1e9).toString(36)}`;
    while (M_IDS.has(v))
        v = `${pfx}_${Math.floor(rng.float() * 1e9).toString(36)}`;
    M_IDS.add(v);
    return v;
};
const rollStats = (rng) => {
    const r = () => rng.int(3, 18);
    return { str: r(), dex: r(), con: r(), int: r(), wis: r(), cha: r() };
};
function createPerson(rng, role, age, sex) {
    const s = sex ?? (rng.chance(0.5) ? 'M' : 'F');
    const a = age ?? rng.int(role === 'child' ? 2 : 16, role === 'elder' ? 70 : 55);
    const pid = id('p', rng);
    const householdId = id('h', rng);
    return {
        id: pid,
        name: (0, names_1.makeName)(s, (arr) => arr[rng.int(0, arr.length - 1)]),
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
function seedVillage(opts = {}) {
    const seed = opts.seed ?? 'day-one';
    const size = opts.size ?? 60;
    const biome = opts.biome ?? 'temperate_forest';
    const name = opts.name ?? 'Greenbrook';
    const rng = new prng_1.PRNG(seed);
    const people = {};
    const households = {};
    const plan = (0, roles_1.scaledRolePlan)(size);
    // ensure critical roles exist
    for (const role of ['elder', 'cleric', 'blacksmith']) {
        if (!plan[role] || plan[role] < 1)
            plan[role] = 1;
    }
    let created = 0;
    for (const [role, count] of Object.entries(plan)) {
        for (let i = 0; i < (count || 0); i++) {
            const p = createPerson(rng, role);
            people[p.id] = p;
            households[p.householdId] = [p.id];
            created++;
        }
    }
    while (created < size) {
        const p = createPerson(rng, 'laborer');
        people[p.id] = p;
        households[p.householdId] = [p.id];
        created++;
    }
    const buildings = {};
    const mkB = (kind) => {
        const b = { id: id('b', rng), kind, hp: 100 };
        buildings[b.id] = b;
    };
    ['longhouse', 'forge', 'shrine', 'well', 'watchtower'].forEach(k => mkB(k));
    const profile = biomes_1.BIOMES[biome];
    const village = {
        id: id('v', rng),
        name, biome,
        pillars: (0, biomes_1.basePillars)(biome),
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
exports.seedVillage = seedVillage;
