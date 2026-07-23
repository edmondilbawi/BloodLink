export const SUPPORTED_ROLES = Object.freeze(["patient", "donor", "admin"]);
export const PUBLIC_ROLES = Object.freeze(["patient", "donor"]);

export const normalizeRole = (
  role,
  { allowed = SUPPORTED_ROLES, fallback = "patient" } = {}
) => {
  const normalized = String(role || "").trim().toLowerCase();
  return allowed.includes(normalized) ? normalized : fallback;
};

export const normalizePublicRole = (role) =>
  normalizeRole(role, { allowed: PUBLIC_ROLES, fallback: "patient" });

export const dashboardPathForRole = (role) => {
  const normalized = normalizeRole(role);
  if (normalized === "admin") return "/admin";
  if (normalized === "donor") return "/donor/dashboard";
  return "/patient/dashboard";
};
