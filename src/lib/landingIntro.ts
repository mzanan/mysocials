const LANDING_PATH = "/";

export const INTRO_HOLD_MS = 2800;
export const INTRO_LEAVE_MS = 300;
export const INTRO_GROW_MS = 500;

export function hasAuthErrorParam(search: string): boolean {
  return new URLSearchParams(search).has("error");
}

export function arrivedByClientNavigation(): boolean {
  if (typeof window === "undefined") return false;
  const [entry] = performance.getEntriesByType("navigation");
  return !!entry && new URL(entry.name).pathname !== LANDING_PATH;
}
