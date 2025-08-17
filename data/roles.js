"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scaledRolePlan = exports.ROLE_QUOTAS = void 0;
exports.ROLE_QUOTAS = {
    farmer: 18, herder: 3, hunter: 3, fisher: 2,
    blacksmith: 1, carpenter: 1, tanner: 1, seamstress: 1, potter: 1, brewer: 1,
    laborer: 8, guard: 2, cleric: 1, elder: 1, trader: 2, child: 12,
};
// For different village sizes, scale linearly but respect minimums for key roles.
function scaledRolePlan(pop) {
    const scale = pop / 60;
    const plan = {};
    for (const [role, base] of Object.entries(exports.ROLE_QUOTAS)) {
        const min = (role === 'blacksmith' || role === 'cleric' || role === 'elder') ? 1 : 0;
        plan[role] = Math.max(min, Math.round((base || 0) * scale));
    }
    return plan;
}
exports.scaledRolePlan = scaledRolePlan;
