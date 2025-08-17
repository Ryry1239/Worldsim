"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.World = exports.generateWorld = void 0;
const seeds_1 = require("@data/seeds");
function generateWorld(seed = 'day-one', size = 60, biome = 'temperate_forest') {
    const { village, rng } = (0, seeds_1.seedVillage)({ seed, size, biome, name: 'Greenbrook' });
    const world = {
        seed, rng, day: 1, village,
        log: [{ day: 1, type: 'festival', summary: `Planting feast in ${village.name}.`, actors: [] }],
        murderLedger: { deaths: 0, murders: 0 }
    };
    return world;
}
exports.generateWorld = generateWorld;
class World {
    constructor() {
        this.population = 0;
        this.status = 'initialized';
    }
    startSimulation() {
        this.status = 'running';
        // Additional logic to start the simulation
    }
    update() {
        // Logic to update the simulation state
    }
    getStatus() {
        return this.status;
    }
    getPopulation() {
        return this.population;
    }
    addPopulation(count) {
        this.population += count;
    }
    removePopulation(count) {
        this.population = Math.max(0, this.population - count);
    }
}
exports.World = World;
