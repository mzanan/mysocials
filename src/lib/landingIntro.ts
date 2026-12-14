const LANDING_PATH = "/";

export function hasAuthErrorParam(search: string): boolean {
  return new URLSearchParams(search).has("error");
}

export function arrivedByClientNavigation(): boolean {
  if (typeof window === "undefined") return false;
  const [entry] = performance.getEntriesByType("navigation");
  return !!entry && new URL(entry.name).pathname !== LANDING_PATH;
}
