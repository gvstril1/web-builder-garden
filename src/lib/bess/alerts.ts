import { readSystem, scenarioSince } from "./simulate";
import type { BessSystem, Health, Snapshot } from "./types";

export type Severity = "critical" | "warning";

export interface Alert {
  key: string;
  rule: string;
  title: string;
  severity: Severity;
  system: BessSystem;
  description: string;
  since: number;
}

interface Finding {
  severity: Severity;
  description: string;
}

interface Rule {
  id: string;
  title: string;
  limit: string;
  check: (s: Snapshot) => Finding | null;
}

const live = (s: Snapshot) => s.status !== "offline";
const warn = (description: string): Finding => ({ severity: "warning", description });
const critical = (description: string): Finding => ({ severity: "critical", description });

export const RULES: Rule[] = [
  {
    id: "high-temp",
    title: "High battery temperature",
    limit: "Warning above 35 °C, critical above 45 °C",
    check: (s) => {
      if (!live(s) || !s.bms || s.bms.cellTMax <= 35) return null;
      const text = `Hottest cell is ${s.bms.cellTMax.toFixed(1)} °C.`;
      return s.bms.cellTMax > 45 ? critical(text) : warn(text);
    },
  },
  {
    id: "low-temp",
    title: "Low battery temperature",
    limit: "Warning below 10 °C, critical below 0 °C",
    check: (s) => {
      if (!live(s) || !s.bms || s.bms.cellTMin >= 10) return null;
      const text = `Coldest cell is ${s.bms.cellTMin.toFixed(1)} °C.`;
      return s.bms.cellTMin < 0 ? critical(text) : warn(text);
    },
  },
  {
    id: "imbalance",
    title: "Voltage imbalance",
    limit: "Warning above 50 mV, critical above 120 mV",
    check: (s) => {
      if (!live(s) || !s.bms || s.bms.deltaMv <= 50) return null;
      const text = `Cells differ by ${s.bms.deltaMv.toFixed(0)} mV.`;
      return s.bms.deltaMv > 120 ? critical(text) : warn(text);
    },
  },
  {
    id: "soc",
    title: "Abnormal state of charge",
    limit: "Below 8% or above 97%",
    check: (s) =>
      live(s) && s.bms && (s.bms.soc < 8 || s.bms.soc > 97)
        ? warn(`State of charge is ${s.bms.soc.toFixed(1)}%.`)
        : null,
  },
  {
    id: "soh",
    title: "Low state of health",
    limit: "Warning below 80%, critical below 70%",
    check: (s) => {
      if (!live(s) || !s.bms || s.bms.soh >= 80) return null;
      const text = `State of health is ${s.bms.soh.toFixed(1)}%.`;
      return s.bms.soh < 70 ? critical(text) : warn(text);
    },
  },
  {
    id: "comms",
    title: "Communication failure",
    limit: "Data delayed or a device not answering",
    check: (s) =>
      s.comm === "delayed"
        ? warn("Telemetry is arriving more than 60 seconds late.")
        : s.comm === "error"
          ? warn("The EMS is not answering, so its readings are missing.")
          : null,
  },
  {
    id: "pcs",
    title: "PCS fault",
    limit: "Any active PCS fault",
    check: (s) => (live(s) && s.pcs?.fault ? critical(`PCS tripped: ${s.pcs.fault}.`) : null),
  },
  {
    id: "bms",
    title: "BMS fault",
    limit: "Battery protection tripped",
    check: (s) =>
      live(s) && s.bms?.protection === "Tripped"
        ? critical("Battery protection has tripped.")
        : null,
  },
  {
    id: "hvac",
    title: "HVAC fault",
    limit: "Any active HVAC fault",
    check: (s) =>
      live(s) && s.hvac?.status === "Fault"
        ? warn(`${s.hvac.cooling}. ${s.hvac.alarm ?? ""}.`)
        : null,
  },
  {
    id: "grid",
    title: "Grid abnormality",
    limit: "Frequency more than 0.3 Hz from rated",
    check: (s) =>
      live(s) && s.pcs && Math.abs(s.pcs.hz - s.system.ratedHz) > 0.3
        ? warn(`Grid frequency is ${s.pcs.hz.toFixed(2)} Hz.`)
        : null,
  },
  {
    id: "offline",
    title: "Device offline",
    limit: "Gateway not responding",
    check: (s) =>
      s.comm === "disconnected"
        ? critical("The site gateway has stopped responding. Readings are the last received.")
        : null,
  },
];

const STEP = 15 * 60_000;

/** When a condition began, looking back up to two days. */
function startOf(rule: Rule, system: BessSystem, now: number) {
  const from = scenarioSince(system) ?? 0;
  let start = Math.floor(now / STEP) * STEP;
  for (let i = 0; i < 192; i += 1) {
    const earlier = start - STEP;
    if (earlier < from) return from;
    if (!rule.check(readSystem(system, earlier))) return start;
    start = earlier;
  }
  return start;
}

const starts = new Map<string, number>();

export function findAlerts(snapshot: Snapshot, now: number): Alert[] {
  return RULES.flatMap((rule) => {
    const key = `${snapshot.system.id}:${rule.id}`;
    const finding = rule.check(snapshot);
    if (!finding) {
      starts.delete(key);
      return [];
    }
    const since = starts.get(key) ?? startOf(rule, snapshot.system, now);
    starts.set(key, since);
    return [
      {
        key: `${key}:${since}`,
        rule: rule.id,
        title: rule.title,
        system: snapshot.system,
        since,
        ...finding,
      },
    ];
  });
}

/** Map marker colour: green healthy, gold warning, red critical, grey offline. */
export function healthOf(snapshot: Snapshot, alerts: Pick<Alert, "severity">[]): Health {
  if (snapshot.status === "offline") return "offline";
  if (alerts.some((alert) => alert.severity === "critical")) return "critical";
  return alerts.length > 0 ? "warning" : "healthy";
}
