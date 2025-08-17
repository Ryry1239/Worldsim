import type { Role } from '@domain/person';

export const ROLE_QUOTAS: Partial<Record<Role, number>> = {
  farmer: 18, herder: 3, hunter: 3, fisher: 2,
  blacksmith: 1, carpenter: 1, tanner: 1, seamstress: 1, potter: 1, brewer: 1,
  laborer: 8, guard: 2, cleric: 1, elder: 1, trader: 2, child: 12,
};

// For different village sizes, scale linearly but respect minimums for key roles.
export function scaledRolePlan(pop: number): Partial<Record<Role, number>> {
  const scale = pop / 60;
  const plan: Partial<Record<Role, number>> = {};
  for (const [role, base] of Object.entries(ROLE_QUOTAS)) {
    const min = (role === 'blacksmith' || role === 'cleric' || role === 'elder') ? 1 : 0;
    plan[role as Role] = Math.max(min, Math.round((base || 0) * scale));
  }
  return plan;
}