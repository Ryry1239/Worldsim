"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generatePopulation = exports.createPerson = exports.rollStats = void 0;
const names_1 = require("@data/names");
/** Roll simple RPG-like stats using the project's PRNG. */
function rollStats(rng) {
    const r = () => rng.int(3, 18);
    return { str: r(), dex: r(), con: r(), int: r(), wis: r(), cha: r() };
}
exports.rollStats = rollStats;
/**
 * Create a single Person.
 * idFn optional: (prefix, rng) => string
 */
function createPerson(rng, role, age, sex, idFn) {
    const s = sex ?? (rng.chance(0.5) ? 'M' : 'F');
    const a = age ?? rng.int(role === 'child' ? 2 : 16, role === 'elder' ? 70 : 55);
    const pid = idFn ? idFn('p', rng) : `p_${Math.floor(rng.float() * 1e9).toString(36)}`;
    const householdId = idFn ? idFn('h', rng) : `h_${Math.floor(rng.float() * 1e9).toString(36)}`;
    return {
        id: pid,
        name: (0, names_1.makeName)(s, (arr) => arr[rng.int(0, arr.length - 1)]),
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
exports.createPerson = createPerson;
/**
 * Generate population maps from a role plan.
 * rolePlan: Partial<Record<Role, number>>
 */
function generatePopulation(rng, rolePlan, idFn) {
    const people = {};
    const households = {};
    let created = 0;
    for (const [roleKey, count] of Object.entries(rolePlan)) {
        const role = roleKey;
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
exports.generatePopulation = generatePopulation;
