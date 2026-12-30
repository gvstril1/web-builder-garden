import { RULES } from "./alerts";
import { availableKwh, readSystem, roundTripEfficiency } from "./simulate";
import type { BessSystem, Snapshot } from "./types";

export type Kind = "live" | "calculated" | "aggregated";
export type Tone = "good" | "watch" | "bad" | "none";

type Agg = ReturnType<typeof aggregate>;

const mean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const present = (values: (number | null | undefined)[]) =>
  values.filter((v): v is number => typeof v === "number");

/** Fleet figures. Systems that are not reporting count as registered but add no readings. */
export function aggregate(snapshots: Snapshot[]) {
  const on = snapshots.filter((s) => s.status !== "offline");
  const bms = on.flatMap((s) => (s.bms ? [{ s, b: s.bms }] : []));
  const pcs = on.flatMap((s) => (s.pcs ? [s.pcs] : []));
  const count = (status: Snapshot["status"]) => snapshots.filter((s) => s.status === status).length;
  const reporting = sum(bms.map(({ s }) => s.system.capacityKwh));
  const weighted = (pick: (b: NonNullable<Snapshot["bms"]>) => number) =>
    reporting ? sum(bms.map(({ s, b }) => pick(b) * s.system.capacityKwh)) / reporting : null;
  const efficiency = mean(present(pcs.map((p) => p.efficiency)));
  return {
    installed: sum(snapshots.map((s) => s.system.capacityKwh)) / 1000,
    available: bms.length ? sum(on.map(availableKwh)) / 1000 : null,
    stored: bms.length ? sum(bms.map(({ b }) => b.remainingKwh)) / 1000 : null,
    soc: weighted((b) => b.soc),
    soh: weighted((b) => b.soh),
    remaining: bms.length
      ? sum(bms.map(({ s, b }) => (s.system.capacityKwh * b.soh) / 100)) / 1000
      : null,
    charge: bms.length ? sum(pcs.map((p) => Math.max(0, -p.activeKw))) / 1000 : null,
    discharge: bms.length ? sum(pcs.map((p) => Math.max(0, p.activeKw))) / 1000 : null,
    rte: efficiency === null ? null : roundTripEfficiency(efficiency),
    cycles: mean(bms.map(({ b }) => b.cycles)),
    dcV: mean(bms.map(({ b }) => b.packV)),
    dcA: bms.length ? sum(bms.map(({ b }) => b.packA)) : null,
    batteryMw: bms.length ? sum(bms.map(({ b }) => b.powerKw)) / 1000 : null,
    acV: mean(pcs.map((p) => p.acV)),
    acA: pcs.length ? sum(pcs.map((p) => p.acA)) : null,
    activeMw: pcs.length ? sum(pcs.map((p) => p.activeKw)) / 1000 : null,
    reactive: pcs.length ? sum(pcs.map((p) => p.reactiveKvar)) : null,
    hz: mean(pcs.map((p) => p.hz)),
    pf: mean(present(pcs.map((p) => p.powerFactor))),
    efficiency,
    total: snapshots.length,
    online: on.length,
    offline: count("offline"),
    charging: count("charging"),
    discharging: count("discharging"),
    idle: count("idle"),
    faulted: count("faulted"),
    maintenance: count("maintenance"),
    criticals: sum(
      snapshots.map((s) => RULES.filter((r) => r.check(s)?.severity === "critical").length),
    ),
    comms: snapshots.length
      ? (snapshots.filter((s) => s.comm === "connected").length / snapshots.length) * 100
      : null,
    tAvg: mean(bms.map(({ b }) => b.temp)),
    tMax: bms.length ? Math.max(...bms.map(({ b }) => b.cellTMax)) : null,
    tMin: bms.length ? Math.min(...bms.map(({ b }) => b.cellTMin)) : null,
    ambient: mean(present(on.map((s) => s.hvac?.external))),
    hvac: on.filter((s) => s.hvac?.status === "Running").length,
    rackDelta: mean(bms.map(({ b }) => b.deltaT)),
  };
}

export interface Metric {
  id: keyof Agg;
  label: string;
  unit: string;
  digits: number;
  note: string;
  /** Kind when showing one system. Fleet-wide figures are aggregated unless calculated. */
  kind: Kind;
  tone?: (value: number) => Tone;
}

const above =
  (watch: number, bad: number) =>
  (v: number): Tone =>
    v > bad ? "bad" : v > watch ? "watch" : "good";
const below =
  (watch: number, bad: number) =>
  (v: number): Tone =>
    v < bad ? "bad" : v < watch ? "watch" : "good";

export const BATTERY_METRICS: Metric[] = [
  {
    id: "installed",
    label: "Total installed capacity",
    unit: "MWh",
    digits: 1,
    note: "Nameplate, all registered systems",
    kind: "aggregated",
  },
  {
    id: "available",
    label: "Total available energy",
    unit: "MWh",
    digits: 1,
    note: "Deliverable above a 10% reserve",
    kind: "calculated",
  },
  {
    id: "stored",
    label: "Total stored energy",
    unit: "MWh",
    digits: 1,
    note: "Energy held in reporting batteries",
    kind: "aggregated",
  },
  {
    id: "soc",
    label: "Average state of charge",
    unit: "%",
    digits: 1,
    note: "Weighted by capacity",
    kind: "aggregated",
    tone: below(15, 8),
  },
  {
    id: "soh",
    label: "Average state of health",
    unit: "%",
    digits: 1,
    note: "Weighted by capacity",
    kind: "aggregated",
    tone: below(85, 75),
  },
  {
    id: "remaining",
    label: "Remaining battery capacity",
    unit: "MWh",
    digits: 1,
    note: "Installed capacity after ageing",
    kind: "calculated",
  },
  {
    id: "charge",
    label: "Charge power",
    unit: "MW",
    digits: 2,
    note: "Drawn by charging systems",
    kind: "aggregated",
  },
  {
    id: "discharge",
    label: "Discharge power",
    unit: "MW",
    digits: 2,
    note: "Delivered by discharging systems",
    kind: "aggregated",
  },
  {
    id: "rte",
    label: "Round-trip efficiency",
    unit: "%",
    digits: 1,
    note: "From PCS and battery losses",
    kind: "calculated",
    tone: below(85, 80),
  },
  {
    id: "cycles",
    label: "Battery cycle count",
    unit: "cycles",
    digits: 0,
    note: "Average per system",
    kind: "aggregated",
  },
];

export const ELECTRICAL_METRICS: Metric[] = [
  {
    id: "dcV",
    label: "DC bus voltage",
    unit: "V",
    digits: 1,
    note: "Battery-side bus",
    kind: "live",
  },
  {
    id: "dcA",
    label: "DC current",
    unit: "A",
    digits: 0,
    note: "Positive when discharging",
    kind: "live",
  },
  {
    id: "batteryMw",
    label: "Battery power",
    unit: "MW",
    digits: 2,
    note: "DC voltage × current",
    kind: "calculated",
  },
  {
    id: "acV",
    label: "AC voltage",
    unit: "V",
    digits: 1,
    note: "PCS output, line to line",
    kind: "live",
  },
  {
    id: "acA",
    label: "AC current",
    unit: "A",
    digits: 0,
    note: "Per phase, all PCS units",
    kind: "live",
  },
  {
    id: "activeMw",
    label: "Active power",
    unit: "MW",
    digits: 2,
    note: "Positive when exporting",
    kind: "live",
  },
  {
    id: "reactive",
    label: "Reactive power",
    unit: "kVAR",
    digits: 0,
    note: "Voltage support",
    kind: "live",
  },
  {
    id: "hz",
    label: "Grid frequency",
    unit: "Hz",
    digits: 3,
    note: "At the grid connection",
    kind: "live",
    tone: (v) => (Math.abs(v - 50) > 0.3 && Math.abs(v - 60) > 0.3 ? "bad" : "good"),
  },
  {
    id: "pf",
    label: "Power factor",
    unit: "",
    digits: 3,
    note: "Active ÷ apparent power",
    kind: "calculated",
    tone: below(0.9, 0.8),
  },
  {
    id: "efficiency",
    label: "PCS efficiency",
    unit: "%",
    digits: 2,
    note: "While converting power",
    kind: "calculated",
    tone: below(95, 90),
  },
];

const attention = above(0, 0);
export const OPERATIONS_METRICS: Metric[] = [
  {
    id: "total",
    label: "Total registered BESS systems",
    unit: "systems",
    digits: 0,
    note: "In the asset registry",
    kind: "aggregated",
  },
  {
    id: "online",
    label: "Online systems",
    unit: "systems",
    digits: 0,
    note: "Sending telemetry",
    kind: "aggregated",
  },
  {
    id: "offline",
    label: "Offline systems",
    unit: "systems",
    digits: 0,
    note: "Not reporting",
    kind: "aggregated",
    tone: (v) => (v > 0 ? "watch" : "good"),
  },
  {
    id: "charging",
    label: "Charging systems",
    unit: "systems",
    digits: 0,
    note: "Taking in energy",
    kind: "aggregated",
  },
  {
    id: "discharging",
    label: "Discharging systems",
    unit: "systems",
    digits: 0,
    note: "Delivering energy",
    kind: "aggregated",
  },
  {
    id: "idle",
    label: "Idle systems",
    unit: "systems",
    digits: 0,
    note: "Ready, no power flow",
    kind: "aggregated",
  },
  {
    id: "faulted",
    label: "Faulted systems",
    unit: "systems",
    digits: 0,
    note: "Stopped by a fault",
    kind: "aggregated",
    tone: attention,
  },
  {
    id: "maintenance",
    label: "Systems under maintenance",
    unit: "systems",
    digits: 0,
    note: "Isolated for work",
    kind: "aggregated",
    tone: (v) => (v > 0 ? "watch" : "good"),
  },
  {
    id: "criticals",
    label: "Active critical alarms",
    unit: "alarms",
    digits: 0,
    note: "Across all systems",
    kind: "aggregated",
    tone: attention,
  },
  {
    id: "comms",
    label: "Communication availability",
    unit: "%",
    digits: 1,
    note: "Systems with a clean link",
    kind: "calculated",
    tone: below(90, 60),
  },
];

export const THERMAL_METRICS: Metric[] = [
  {
    id: "tAvg",
    label: "Average battery temperature",
    unit: "°C",
    digits: 1,
    note: "All reporting batteries",
    kind: "aggregated",
    tone: above(32, 42),
  },
  {
    id: "tMax",
    label: "Maximum battery temperature",
    unit: "°C",
    digits: 1,
    note: "Hottest cell in the fleet",
    kind: "aggregated",
    tone: above(35, 45),
  },
  {
    id: "tMin",
    label: "Minimum battery temperature",
    unit: "°C",
    digits: 1,
    note: "Coldest cell in the fleet",
    kind: "aggregated",
    tone: below(10, 0),
  },
  {
    id: "ambient",
    label: "Average ambient temperature",
    unit: "°C",
    digits: 1,
    note: "Simulated site sensors",
    kind: "aggregated",
  },
  {
    id: "hvac",
    label: "HVAC operating status",
    unit: "running",
    digits: 0,
    note: "Others on standby or faulted",
    kind: "aggregated",
  },
  {
    id: "rackDelta",
    label: "Temperature difference across racks",
    unit: "°C",
    digits: 1,
    note: "Average spread within a battery",
    kind: "calculated",
    tone: above(5, 8),
  },
];

const STEP = 3_600_000;
export const TREND_POINTS = 25;

/** Hourly aggregates for the last day, ending at the current hour. */
export function aggregateTrend(systems: BessSystem[], now: number) {
  const end = Math.floor(now / STEP) * STEP;
  return Array.from({ length: TREND_POINTS }, (_, i) => {
    const t = end - (TREND_POINTS - 1 - i) * STEP;
    return aggregate(systems.filter((s) => s.registeredAt <= t).map((s) => readSystem(s, t)));
  });
}
