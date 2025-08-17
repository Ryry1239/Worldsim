import { generateWorld } from '@sim/world';

export function dayOne(seed = 'day-one-seed') {
  return generateWorld(seed, 60, 'temperate_forest');
}

export function initializeDayOne() {
    // Set up the initial state of the world for day one
    console.log("Initializing Day One of the simulation...");
    
    // Additional setup logic can be added here
}