"use strict";
// This file serves as the entry point for the application. It initializes the simulation and starts the world.
Object.defineProperty(exports, "__esModule", { value: true });
const day_one_1 = require("@sim/scenarios/day_one");
const tick_1 = require("@sim/tick");
const DAYS = Number(process.env.DAYS ?? process.argv[2] ?? 14);
const SEED = process.env.SEED ?? 'day-one-seed';
const world = (0, day_one_1.dayOne)(SEED);
// helpers
const round1 = (n) => Number.isFinite(n) ? Number(n.toFixed(1)) : n;
console.log(`✅ Village "${world.village.name}" created. Day ${world.day}. Pop: ${Object.keys(world.village.people).length}`);
console.log(`Biome: ${world.village.biome} | Resources: { food: ${round1(world.village.resources.food)}, wood: ${round1(world.village.resources.wood)}, water: ${round1(world.village.resources.water)}, morale: ${round1(world.village.resources.morale)} }`);
let prev = { ...world.village.resources };
for (let d = 0; d < DAYS; d++) {
    (0, tick_1.tick)(world);
    const v = world.village;
    const dFood = round1(v.resources.food - prev.food);
    const dWater = round1(v.resources.water - prev.water);
    console.log(`Day ${world.day} | Pop=${Object.keys(v.people).length} | ` +
        `Food=${round1(v.resources.food)} (${dFood >= 0 ? '+' : ''}${dFood}) | ` +
        `Water=${round1(v.resources.water)} (${dWater >= 0 ? '+' : ''}${dWater}) | ` +
        `Morale=${round1(v.resources.morale)}`);
    const todays = world.log.filter(e => e.day === world.day - 1);
    if (todays.length) {
        console.log('Events:', todays.map(e => `${e.day}:${e.type}:${e.summary}`).join(' | '));
    }
    prev = { ...v.resources };
}
console.log('Done.');
