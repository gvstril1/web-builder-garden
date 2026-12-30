import type { BessSystem, Snapshot } from "./types";

export interface FleetEntry {
  system: BessSystem;
  snapshot: Snapshot;
}

export interface FleetFilters {
  q?: string;
  organization?: string;
  state?: string;
  district?: string;
  capacity?: string;
  status?: string;
  chemistry?: string;
}

const KEYS = ["q", "organization", "state", "district", "capacity", "status", "chemistry"] as const;

export const CAPACITY_BANDS: Record<string, [string, number, number]> = {
  small: ["Under 10 MWh", 0, 10_000],
  medium: ["10 to 40 MWh", 10_000, 40_000],
  large: ["40 MWh and above", 40_000, Infinity],
};

export function parseFilters(search: Record<string, unknown>): FleetFilters {
  const filters: FleetFilters = {};
  for (const key of KEYS) {
    const value = search[key];
    if (typeof value === "string" && value) filters[key] = value;
  }
  return filters;
}

export function applyFilters(entries: FleetEntry[], f: FleetFilters) {
  const q = f.q?.trim().toLowerCase();
  const band = f.capacity ? CAPACITY_BANDS[f.capacity] : undefined;
  return entries.filter(({ system: s, snapshot }) => {
    if (f.organization && s.organization !== f.organization) return false;
    if (f.state && s.state !== f.state) return false;
    if (f.district && s.district !== f.district) return false;
    if (f.chemistry && s.chemistry !== f.chemistry) return false;
    if (f.status && snapshot.status !== f.status) return false;
    if (band && (s.capacityKwh < band[1] || s.capacityKwh >= band[2])) return false;
    return (
      !q ||
      [s.id, s.name, s.organization, s.customer, s.site, s.district, s.state].some((value) =>
        value.toLowerCase().includes(q),
      )
    );
  });
}
