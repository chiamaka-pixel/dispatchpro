// Shared by the browser and the server. No secrets here.

export type Role = "admin" | "dispatcher" | "driver" | "customer";

// Which area opens for each role. A customer has no area yet.
export function homePathForRole(role: Role): string | null {
  if (role === "admin" || role === "dispatcher") return "/dispatch";
  if (role === "driver") return "/driver";
  return null;
}