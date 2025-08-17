"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createVillage = void 0;
const biomes_1 = require("@data/biomes");
const buildings_1 = require("@data/buildings");
const roles_1 = require("@data/roles");
const person_1 = require("@domain/person");
function createVillage(opts) {
    const rng = opts.rng;
    if (!rng)
        throw new Error('createVillage requires rng');
    const name = opts.name ?? 'Greenbrook';
    const biome = opts.biome ?? 'temperate_forest';
    const size = opts.size ?? 60;
    const idFn = opts.idFn;
    const personFactory = opts.personFactory ?? ((r, plan, i) => (0, person_1.generatePopulation)(r, plan, i));
    // build role plan and ensure critical roles
    const plan = (0, roles_1.scaledRolePlan)(size);
    for (const role of ['elder', 'cleric', 'blacksmith']) {
        if (!plan[role] || plan[role] < 1)
            plan[role] = 1;
    }
    // generate people
    const { people, households, created } = personFactory(rng, plan, idFn);
    let total = created;
    // top up with laborers if needed
    while (total < size) {
        const p = (0, person_1.createPerson)(rng, 'laborer', undefined, undefined, idFn);
        people[p.id] = p;
        households[p.householdId] = households[p.householdId] || [];
        households[p.householdId].push(p.id);
        total++;
    }
    // buildings & resources
    const buildings = (0, buildings_1.starterBuildings)();
    const profile = biomes_1.BIOMES[biome];
    const vid = idFn ? idFn('v', rng) : `v_${Math.floor(rng.float() * 1e9).toString(36)}`;
    const pillars = (0, biomes_1.basePillars)(biome);
    const resources = {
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
exports.createVillage = createVillage;
