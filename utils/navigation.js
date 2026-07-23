import { dashboardPathForRole, normalizeRole } from "./roles.js";

export const donorCtaForSession = (session) => {
  if (!session) {
    return { href: "/register?role=donor", label: "Register as donor" };
  }

  const role = normalizeRole(session.role);
  if (role === "donor") {
    return { href: "/donor/register", label: "Update donor profile" };
  }
  if (role === "admin") {
    return { href: "/admin#donors", label: "Review donors" };
  }
  return {
    href: "/patient/dashboard?donor_intent=1",
    label: "Donor registration"
  };
};

export const accountNavigationForSession = (session) =>
  session
    ? { href: dashboardPathForRole(session.role), label: "Dashboard" }
    : { href: "/login", label: "Sign in" };
