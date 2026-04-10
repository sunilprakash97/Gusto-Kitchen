
export function isStaffSessionUser(user: unknown): boolean {
  if (!user || typeof user !== "object") return false;
  const u = user as Record<string, unknown>;
  return (
    u.isStaff === true ||
    u.isAdmin === true ||
    u.staffViaCredentials === true ||
    u.adminViaCredentials === true
  );
}
