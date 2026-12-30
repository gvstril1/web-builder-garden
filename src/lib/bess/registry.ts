/*
 * Asset registry. Additions are kept in this browser because the prototype's mock sign-in
 * cannot protect a shared database. Swap this module for a server-backed store once real
 * administrator accounts exist.
 */
import { useSyncExternalStore } from "react";

import { DEMO_FLEET } from "./demo-fleet";
import type { BessSystem } from "./types";

const KEY = "energygrid.bess-registry.v1";

export interface WorkOrder {
  id: string;
  systemId: string;
  type: string;
  date: string;
  notes: string;
  engineer: string;
  status: "scheduled" | "completed";
}

interface Registry {
  added: BessSystem[];
  acknowledged: Record<string, { at: number; by: string }>;
  work: WorkOrder[];
  completed: string[];
}

const EMPTY: Registry = { added: [], acknowledged: {}, work: [], completed: [] };

const isSystem = (value: unknown): value is BessSystem =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "lat" in value &&
  typeof value.lat === "number" &&
  "capacityKwh" in value &&
  typeof value.capacityKwh === "number" &&
  "commissionedOn" in value &&
  typeof value.commissionedOn === "string";

let state: Registry | undefined;
let all: BessSystem[] = DEMO_FLEET;
const listeners = new Set<() => void>();

function load(): Registry {
  if (state) return state;
  let next = EMPTY;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Registry> | null;
    if (raw && typeof raw === "object") {
      next = {
        added: Array.isArray(raw.added) ? raw.added.filter(isSystem) : [],
        acknowledged: raw.acknowledged ?? {},
        work: Array.isArray(raw.work) ? raw.work : [],
        completed: Array.isArray(raw.completed) ? raw.completed : [],
      };
    }
  } catch {
    // Unreadable record: start from the demo fleet.
  }
  state = next;
  all = [...next.added, ...DEMO_FLEET];
  return next;
}

function update(change: (current: Registry) => Registry) {
  const next = change(load());
  localStorage.setItem(KEY, JSON.stringify(next));
  state = next;
  all = [...next.added, ...DEMO_FLEET];
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    state = undefined;
    load();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useRegistry = () => useSyncExternalStore(subscribe, load, () => EMPTY);

export function allSystems() {
  load();
  return all;
}
export const useSystems = () => useSyncExternalStore(subscribe, allSystems, () => DEMO_FLEET);

export function addSystem(system: BessSystem) {
  if (allSystems().some((s) => s.id === system.id))
    throw new Error(`${system.id} is already registered.`);
  update((r) => ({ ...r, added: [system, ...r.added] }));
}

export function linkSystem(id: string) {
  update((r) => ({ ...r, added: r.added.map((s) => (s.id === id ? { ...s, linked: true } : s)) }));
}

export function removeSystem(id: string) {
  update((r) => ({
    ...r,
    added: r.added.filter((s) => s.id !== id),
    work: r.work.filter((w) => w.systemId !== id),
  }));
}

export function acknowledge(key: string, by: string) {
  update((r) => ({ ...r, acknowledged: { ...r.acknowledged, [key]: { at: Date.now(), by } } }));
}

const dayFromNow = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const DEMO_WORK: [string, string, string, number, string][] = [
  ["EG-WB-011", "Preventive service", "Contactor inspection and torque check", 0, "R. Banerjee"],
  ["EG-RJ-002", "Corrective repair", "Replace HVAC compressor 2", 1, "M. Rathore"],
  ["EG-AP-004", "Corrective repair", "Check PCS DC contactor feedback wiring", 1, "S. Reddy"],
  ["EG-GJ-014", "Cell balancing", "Balance rack 4 and recheck cell voltages", 3, "K. Jadeja"],
  ["EG-GJ-001", "Preventive service", "Quarterly thermal scan", 12, "A. Solanki"],
  ["EG-KA-003", "Preventive service", "Air filter replacement", -9, "V. Gowda"],
  ["EG-DL-009", "Firmware review", "BMS firmware compatibility check", -16, "P. Khanna"],
  ["EG-GJ-001", "Preventive service", "Quarterly thermal scan", -78, "A. Solanki"],
  ["EG-RJ-002", "Preventive service", "Coolant level and pump check", -41, "M. Rathore"],
  ["EG-LA-010", "Inspection", "Winter heating readiness", -58, "T. Namgyal"],
];

export function workOrders(registry: Registry): WorkOrder[] {
  const demo = DEMO_WORK.map(([systemId, type, notes, days, engineer], index): WorkOrder => {
    const id = `WO-${2401 + index}`;
    return {
      id,
      systemId,
      type,
      notes,
      engineer,
      date: dayFromNow(days),
      status: days < 0 || registry.completed.includes(id) ? "completed" : "scheduled",
    };
  });
  return [...registry.work, ...demo].sort((a, b) => b.date.localeCompare(a.date));
}

export function scheduleWork(order: Omit<WorkOrder, "id" | "status">) {
  update((r) => ({
    ...r,
    work: [
      { ...order, id: `WO-${Date.now().toString(36).toUpperCase()}`, status: "scheduled" },
      ...r.work,
    ],
  }));
}

export function completeWork(id: string) {
  update((r) => ({
    ...r,
    completed: [...r.completed, id],
    work: r.work.map((w) => (w.id === id ? { ...w, status: "completed" } : w)),
  }));
}
