"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.starterBuildings = exports.BLUEPRINTS = void 0;
exports.BLUEPRINTS = [
    { kind: 'longhouse', buildCost: { wood: 30 }, maintenance: { wood: 1 }, capacity: 40 },
    { kind: 'forge', buildCost: { wood: 10, ore: 5 }, maintenance: { wood: 1 } },
    { kind: 'shrine', buildCost: { wood: 6 }, maintenance: {} },
    { kind: 'well', buildCost: { wood: 8 }, maintenance: {} },
    { kind: 'watchtower', buildCost: { wood: 12 }, maintenance: { wood: 1 } },
    { kind: 'tannery', buildCost: { wood: 8 }, maintenance: {} },
    { kind: 'brewery', buildCost: { wood: 8 }, maintenance: {} },
    { kind: 'carpenter', buildCost: { wood: 8 }, maintenance: {} },
];
function starterBuildings() {
    const mk = (kind) => {
        const id = `b_${kind}_${Math.random().toString(36).slice(2, 8)}`;
        return { id, kind, hp: 100 };
    };
    return ['longhouse', 'forge', 'shrine', 'well', 'watchtower'].reduce((acc, k) => {
        const b = mk(k);
        acc[b.id] = b;
        return acc;
    }, {});
}
exports.starterBuildings = starterBuildings;
