/**
 * Admin roles, lowest first. The server enforces them; the screens only hide
 * what a role cannot do. Mirrors server/src/middleware/auth.ts.
 */
export type AdminRole = 'viewer' | 'admin' | 'super_admin';
const RANK: Record<AdminRole, number> = { viewer: 0, admin: 1, super_admin: 2 };

/** In the admins' words. What they may open is a second question: access.ts. */
export const ROLE_LABELS: Record<AdminRole, string> = { viewer: 'Can only look', admin: 'Can change things', super_admin: 'Super admin' };

/** True when the admin's role is at least `needed`. An unknown role counts as viewer. */
export function hasRole(admin: { role?: string } | null | undefined, needed: AdminRole): boolean {
    return (RANK[admin?.role as AdminRole] ?? RANK.viewer) >= RANK[needed];
}
