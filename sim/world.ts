import type { WorldEvent } from '@domain/events';
import type { Village } from '@domain/village';
import { seedVillage } from '@data/seeds';
import { PRNG } from '@core/prng';

export interface WorldState {
  seed: string;
  rng: PRNG;
  day: number;
  village: Village;
  log: WorldEvent[];
  murderLedger: { deaths: number; murders: number };
}

export function generateWorld(seed = 'day-one', size = 60, biome: Village['biome'] = 'temperate_forest'): WorldState {
  const { village, rng } = seedVillage({ seed, size, biome, name: 'Greenbrook' });
  const world: WorldState = {
    seed, rng, day: 1, village,
    log: [{ day: 1, type: 'festival', summary: `Planting feast in ${village.name}.`, actors: [] }],
    murderLedger: { deaths: 0, murders: 0 }
  };
  return world;
}

export class World {
    private population: number;
    private status: string;

    constructor() {
        this.population = 0;
        this.status = 'initialized';
    }

    public startSimulation(): void {
        this.status = 'running';
        // Additional logic to start the simulation
    }

    public update(): void {
        // Logic to update the simulation state
    }

    public getStatus(): string {
        return this.status;
    }

    public getPopulation(): number {
        return this.population;
    }

    public addPopulation(count: number): void {
        this.population += count;
    }

    public removePopulation(count: number): void {
        this.population = Math.max(0, this.population - count);
    }
}