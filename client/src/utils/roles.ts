export type AppRole = "admin" | "employee";

const ROLE_ALIASES: Record<string, AppRole> = {
  admin: "admin",
  administrateur: "admin",
  employee: "employee",
  emp: "employee",
  employe: "employee",
};

const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Administrateur",
  employee: "Employe",
};

export const normalizeRole = (role?: string | null): AppRole | null => {
  if (!role) {
    return null;
  }

  const normalized = role.toString().trim().toLowerCase();
  return ROLE_ALIASES[normalized] ?? null;
};

export const getRoleLabel = (role?: string | null) => {
  const normalizedRole = normalizeRole(role);

  if (normalizedRole) {
    return ROLE_LABELS[normalizedRole];
  }

  if (!role) {
    return "Role inconnu";
  }

  const cleanedRole = role.toString().trim();
  return cleanedRole || "Role inconnu";
};

export const roleMatchesAllowed = (
  role: string | null | undefined,
  allowedRoles: string[]
) => {
  const normalizedRole = normalizeRole(role);

  if (!normalizedRole) {
    return false;
  }

  return allowedRoles.some((allowedRole) => normalizeRole(allowedRole) === normalizedRole);
};

export const getDefaultRouteForRole = (role?: string | null) => {
  const normalizedRole = normalizeRole(role);

  if (normalizedRole === "admin") {
    return "/dashboard";
  }

  return "/access-denied";
};
