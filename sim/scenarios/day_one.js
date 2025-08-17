"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeDayOne = exports.dayOne = void 0;
const world_1 = require("@sim/world");
function dayOne(seed = 'day-one-seed') {
    return (0, world_1.generateWorld)(seed, 60, 'temperate_forest');
}
exports.dayOne = dayOne;
function initializeDayOne() {
    // Set up the initial state of the world for day one
    console.log("Initializing Day One of the simulation...");
    // Additional setup logic can be added here
}
exports.initializeDayOne = initializeDayOne;
