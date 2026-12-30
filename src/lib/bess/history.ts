import { readRacks, readSystem, commissionedAt } from "./simulate";
import type { BessSystem, Snapshot } from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const IST = 5.5 * HOUR;

export type HistoryId =
  | "soc"
  | "soh"
  | "power"
  | "charged"
  | "discharged"
  | "temp"
  | "rackV"
  | "efficiency"
  | "cycles"
  | "availability"
  | "throughput";

export interface HistoryMetric {
  id: HistoryId;
  label: string;
  unit: string;
  digits: number;
  daily?: true;
  read?: (s: Snapshot) => number | null;
}

export const HISTORY_METRICS: HistoryMetric[] = [
  { id: "soc", label: "State of charge", unit: "%", digits: 1, read: (s) => s.bms?.soc ?? null },
  { id: "soh", label: "State of health", unit: "%", digits: 2, read: (s) => s.bms?.soh ?? null },
  {
    id: "power",
    label: "Charge / discharge power",
    unit: "kW",
    digits: 0,
    read: (s) => s.pcs?.activeKw ?? null,
  },
  { id: "charged", label: "Daily energy charged", unit: "kWh", digits: 0, daily: true },
  { id: "discharged", label: "Daily energy discharged", unit: "kWh", digits: 0, daily: true },
  {
    id: "temp",
    label: "Battery temperature",
    unit: "°C",
    digits: 1,
    read: (s) => s.bms?.temp ?? null,
  },
  {
    id: "rackV",
    label: "Rack-level voltage",
    unit: "V",
    digits: 1,
    read: (s) => readRacks(s)[0]?.volts ?? null,
  },
  {
    id: "efficiency",
    label: "PCS efficiency",
    unit: "%",
    digits: 2,
    read: (s) => s.pcs?.efficiency ?? null,
  },
  {
    id: "cycles",
    label: "Cycle count",
    unit: "cycles",
    digits: 1,
    read: (s) => s.bms?.cycles ?? null,
  },
  {
    id: "availability",
    label: "System availability",
    unit: "%",
    digits: 2,
    read: (s) => s.ems?.availability ?? null,
  },
  { id: "throughput", label: "Energy throughput", unit: "kWh", digits: 0, daily: true },
];

export interface Point {
  t: number;
  value: number | null;
}

/** Readings during an outage are gaps, not repeats of the last value. */
function sampled(system: BessSystem, t: number) {
  const snapshot = readSystem(system, t);
  return snapshot.status === "offline" ? null : snapshot;
}

export function buildHistory(system: BessSystem, from: number, to: number) {
  const start = Math.max(from, commissionedAt(system));
  const series = Object.fromEntries(HISTORY_METRICS.map((m) => [m.id, [] as Point[]])) as Record<
    HistoryId,
    Point[]
  >;
  if (!system.linked || start >= to) return series;

  const step = Math.max(60_000, (to - start) / 168);
  for (let t = start; t <= to; t += step) {
    const snapshot = sampled(system, t);
    for (const metric of HISTORY_METRICS)
      if (metric.read)
        series[metric.id].push({ t, value: snapshot ? metric.read(snapshot) : null });
  }

  const slice = to - start <= 2 * HOUR ? 60_000 : 10 * 60_000;
  const hours = slice / HOUR;
  const days = new Map<number, { charged: number; discharged: number }>();
  for (let t = start; t < to; t += slice) {
    const day = Math.floor((t + IST) / DAY) * DAY - IST;
    const total = days.get(day) ?? { charged: 0, discharged: 0 };
    const kw = sampled(system, t)?.pcs?.activeKw ?? 0;
    if (kw < 0) total.charged -= kw * hours;
    else total.discharged += kw * hours;
    days.set(day, total);
  }
  for (const [t, total] of days) {
    series.charged.push({ t, value: total.charged });
    series.discharged.push({ t, value: total.discharged });
    series.throughput.push({ t, value: total.charged + total.discharged });
  }
  return series;
}

export function summarize(points: Point[]) {
  const values = points.flatMap((p) => (p.value === null ? [] : [p.value]));
  if (!values.length) return null;
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    avg: values.reduce((a, b) => a + b, 0) / values.length,
  };
}

const cell = (value: string) => {
  // A leading formula character would run as a formula in a spreadsheet.
  const safe = /^[=+\-@\t]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
};

export function historyCsv(system: BessSystem, series: Record<HistoryId, Point[]>) {
  const rows = ["data_source,system_id,system_name,timestamp,metric,value,unit"];
  for (const metric of HISTORY_METRICS)
    for (const point of series[metric.id])
      rows.push(
        [
          "SIMULATED",
          cell(system.id),
          cell(system.name),
          new Date(point.t).toISOString(),
          cell(metric.label),
          point.value === null ? "" : point.value.toFixed(3),
          cell(metric.unit),
        ].join(","),
      );
  return `${rows.join("\r\n")}\r\n`;
}
