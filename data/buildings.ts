import type { Village, Building } from '@domain/village';

export interface BuildingBlueprint {
  kind: Building['kind'];
  buildCost: Partial<Village['resources']>;
  maintenance: Partial<Village['resources']>;
  capacity?: number; // e.g., longhouse seats or cottages per household
}

export const BLUEPRINTS: BuildingBlueprint[] = [
  { kind: 'longhouse', buildCost: { wood: 30 }, maintenance: { wood: 1 }, capacity: 40 },
  { kind: 'forge',      buildCost: { wood: 10, ore: 5 }, maintenance: { wood: 1 } },
  { kind: 'shrine',     buildCost: { wood: 6 }, maintenance: {} },
  { kind: 'well',       buildCost: { wood: 8 }, maintenance: {} },
  { kind: 'watchtower', buildCost: { wood: 12 }, maintenance: { wood: 1 } },
  { kind: 'tannery',    buildCost: { wood: 8 }, maintenance: {} },
  { kind: 'brewery',    buildCost: { wood: 8 }, maintenance: {} },
  { kind: 'carpenter',  buildCost: { wood: 8 }, maintenance: {} },
];

export function starterBuildings(): Record<string, Building> {
  const mk = (kind: Building['kind']) => {
    const id = `b_${kind}_${Math.random().toString(36).slice(2,8)}`;
    return { id, kind, hp: 100 } as Building;
  };
  return [ 'longhouse', 'forge', 'shrine', 'well', 'watchtower' ].reduce((acc, k) => {
    const b = mk(k as Building['kind']); acc[b.id] = b; return acc;
  }, {} as Record<string, Building>);
}