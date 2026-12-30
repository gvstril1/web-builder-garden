/*
 * SIMULATED TELEMETRY, prototype only.
 * No battery is connected. Readings are a pure function of a system and a time, so live
 * values, history and exports agree with each other. To connect real devices, replace
 * `readSystem` and `linkStats` with the gateway's data; screens read nothing else.
 */
import type {
  BessSystem,
  BmsReading,
  CommState,
  EmsReading,
  HvacReading,
  OperationalStatus,
  PcsReading,
  Quality,
  Snapshot,
} from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** One-way battery loss, so round-trip efficiency = (PCS × battery)². */
const BATTERY_LEG = 0.978;
export const RESERVE_SOC = 10;

function seedOf(id: string) {
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) / 4294967296;
}

function wave(seed: number, t: number, periodMs: number) {
  const x = (t / periodMs) * Math.PI * 2;
  return 0.6 * Math.sin(x + seed * 40) + 0.4 * Math.sin(x * 2.7 + seed * 90);
}

export const indiaHour = (t: number) => (((t / HOUR + 5.5) % 24) + 24) % 24;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function scenarioSince(system: BessSystem) {
  if (!system.scenario) return null;
  return Math.floor(Date.now() / DAY) * DAY - system.scenario.hoursAgo * HOUR;
}

function activeScenario(system: BessSystem, t: number) {
  const since = scenarioSince(system);
  return since !== null && t >= since ? system.scenario?.kind : undefined;
}

export const commissionedAt = (system: BessSystem) =>
  Date.parse(`${system.commissionedOn}T00:00:00+05:30`);

/** Daily charge, hold, discharge, rest cycle sized from the system's own ratings. */
function cycle(system: BessSystem, t: number, seed: number, soh: number) {
  const low = 14 + seed * 10;
  const high = 90 + seed * 4;
  const energy = ((high - low) / 100) * system.capacityKwh * (soh / 100);
  const limit = 0.82;
  let chargeH = energy / BATTERY_LEG / (limit * Math.min(system.chargeKw, system.pcsRatingKw));
  let dischargeH =
    (energy * BATTERY_LEG) / (limit * Math.min(system.dischargeKw, system.pcsRatingKw));
  const squeeze = Math.max(1, (chargeH + dischargeH) / 21);
  chargeH /= squeeze;
  dischargeH /= squeeze;
  const start = 9 + (seed * 9 - 5);
  const dischargeAt = clamp(8.5, chargeH + 0.8, 23.5 - dischargeH);
  const x = (indiaHour(t) - start + 48) % 24;

  if (x < chargeH) {
    return {
      soc: low + ((high - low) * x) / chargeH,
      kw: -energy / BATTERY_LEG / chargeH,
      mode: "charging" as const,
    };
  }
  if (x < dischargeAt) return { soc: high, kw: 0, mode: "idle" as const };
  if (x < dischargeAt + dischargeH) {
    return {
      soc: high - ((high - low) * (x - dischargeAt)) / dischargeH,
      kw: (energy * BATTERY_LEG) / dischargeH,
      mode: "discharging" as const,
    };
  }
  return { soc: low, kw: 0, mode: "idle" as const };
}

export function simulatedAmbient(system: BessSystem, t: number) {
  const seed = seedOf(system.id);
  const month = new Date(t).getUTCMonth();
  const season = Math.cos(((month - 5) / 12) * Math.PI * 2);
  const swing = 5.5 * Math.cos(((indiaHour(t) - 15) / 24) * Math.PI * 2);
  const northern = Math.max(0, Math.abs(system.lat) - 12);
  return (
    27.5 +
    season * (1.5 + northern * 0.36) -
    northern * 0.16 +
    swing +
    (system.climateOffset ?? 0) +
    wave(seed, t, 5 * HOUR) * 0.8
  );
}

function measure(system: BessSystem, t: number) {
  const seed = seedOf(system.id);
  const scenario = activeScenario(system, t);
  const halted = scenario === "pcs-fault" || scenario === "maintenance";
  const since = scenarioSince(system) ?? t;

  const days = Math.max(0, (t - commissionedAt(system)) / DAY);
  const cycles = days * 0.74;
  const soh = clamp(
    100 - (cycles / system.cycleLife) * 20 - (days / 365) * 0.9 - seed * 0.8,
    60,
    100,
  );
  const plan = cycle(system, halted ? since : t, seed, soh);
  const kw = halted ? 0 : plan.kw * (1 + wave(seed, t, 47_000) * 0.006);
  const load = Math.abs(kw) / Math.max(1, system.dischargeKw);

  const ambient = simulatedAmbient(system, t);
  const hvacHours = scenario === "hvac-fault" ? (t - since) / HOUR : 0;
  const temp =
    24.5 +
    load * 4.5 +
    (ambient - 25) * 0.16 +
    wave(seed, t, 38 * 60_000) * 0.35 +
    (hvacHours > 0 ? 9.5 * (1 - Math.exp(-hvacHours / 2)) : 0);

  const cellNominal = { LFP: 3.2, NMC: 3.65, LTO: 2.3, "Sodium-ion": 3.0, Other: 3.2 }[
    system.chemistry
  ];
  const series = Math.max(1, Math.round(system.nominalV / cellNominal));
  const packV = clamp(
    series * cellNominal * (0.97 + (plan.soc / 100) * 0.075) -
      (kw / system.dischargeKw) * series * 0.012,
    system.minV,
    system.maxV,
  );
  const deltaMv =
    scenario === "imbalance"
      ? 78 + wave(seed, t, 90_000) * 4
      : 13 + seed * 9 + wave(seed, t, 90_000) * 2;
  const deltaT = 2.4 + seed * 1.4 + load * 1.2 + (hvacHours > 0 ? 2.8 : 0);

  const bms: BmsReading = {
    soc: plan.soc,
    soh,
    packV,
    packA: (kw * 1000) / packV,
    powerKw: kw,
    remainingKwh: (plan.soc / 100) * system.capacityKwh * (soh / 100),
    temp,
    cellVMax: packV / series + deltaMv / 2200,
    cellVMin: packV / series - deltaMv / 2200 - deltaMv / 11_000,
    cellTMax: temp + deltaT * 0.55,
    cellTMin: temp - deltaT * 0.45,
    deltaMv,
    deltaT,
    cycles,
    protection: scenario === "imbalance" || hvacHours > 0 ? "Warning" : "Normal",
  };
  bms.cellVMin = bms.cellVMax - deltaMv / 1000;

  const moving = Math.abs(kw) > 1;
  const efficiency = 0.971 + seed * 0.01 - load * 0.003 + wave(seed, t, 11 * 60_000) * 0.0008;
  const activeKw = kw > 0 ? kw * efficiency : kw / efficiency;
  const reactiveKvar = moving
    ? Math.abs(activeKw) * (0.13 + seed * 0.08 + wave(seed, t, 70_000) * 0.01)
    : 0;
  const apparentKva = Math.hypot(activeKw, reactiveKvar);
  const acV = system.acV * (1.004 + wave(seed, t, 130_000) * 0.006);
  const pcs: PcsReading = {
    acV,
    acA: (apparentKva * 1000) / (Math.sqrt(3) * acV),
    dcV: packV,
    dcA: bms.packA,
    activeKw,
    reactiveKvar,
    apparentKva,
    powerFactor: moving ? Math.abs(activeKw) / apparentKva : null,
    // One synchronous grid: every site sees nearly the same frequency.
    hz: system.ratedHz + wave(0.31, t, 210_000) * 0.035,
    efficiency: moving ? efficiency * 100 : null,
    mode:
      scenario === "pcs-fault"
        ? "Tripped"
        : scenario === "maintenance"
          ? "Isolated"
          : plan.mode === "charging"
            ? "Rectifier (charging)"
            : plan.mode === "discharging"
              ? "Inverter (discharging)"
              : "Standby",
    temp: 31 + load * 17 + (ambient - 25) * 0.3 + (scenario === "pcs-fault" ? 6 : 0),
    fault: scenario === "pcs-fault" ? "DC contactor feedback mismatch" : null,
  };

  const hour = indiaHour(t);
  const solarSite = /solar|microgrid|industrial/i.test(system.installationType);
  const sun = Math.max(0, Math.sin(((hour - 6.4) / 11.4) * Math.PI));
  const solarKw = solarSite && hour > 6.4 && hour < 17.8 ? system.chargeKw * 1.25 * sun ** 1.2 : 0;
  const loadKw =
    system.dischargeKw *
    (0.42 + 0.16 * Math.exp(-((hour - 20) ** 2) / 7) + 0.05 * wave(seed, t, 26 * 60_000));
  const grid = loadKw - solarKw - activeKw;
  const ems: EmsReading = {
    chargeCmdKw: activeKw < 0 ? Math.round(-activeKw / 50) * 50 : 0,
    dischargeCmdKw: activeKw > 0 ? Math.round(activeKw / 50) * 50 : 0,
    setpointKw: Math.round(activeKw / 50) * 50,
    mode: halted ? "Manual hold" : solarSite ? "Solar time-shift" : "Peak support",
    importKw: Math.max(0, grid),
    exportKw: Math.max(0, -grid),
    solarKw,
    loadKw,
    dispatch: halted ? "Suspended" : moving ? "Following schedule" : "Waiting for next window",
    availability: availability(system, t),
  };

  const cooling = temp > 26.2 || load > 0.3;
  const hvac: HvacReading = {
    internal: temp - 2.1,
    external: ambient,
    humidity: clamp(43 + seed * 9 + wave(seed, t, 4 * HOUR) * 4, 20, 80),
    status: scenario === "hvac-fault" ? "Fault" : cooling ? "Running" : "Standby",
    cooling: scenario === "hvac-fault" ? "Compressor 2 stopped" : cooling ? "Active" : "Off",
    ventilation: scenario === "hvac-fault" ? "Forced, high speed" : "Normal",
    alarm: scenario === "hvac-fault" ? "Cooling capacity reduced" : null,
  };

  const status: OperationalStatus =
    scenario === "pcs-fault" ? "faulted" : scenario === "maintenance" ? "maintenance" : plan.mode;
  return { status, bms, pcs, ems, hvac };
}

/** Share of the day the system was able to operate. */
export function availability(system: BessSystem, t: number) {
  const seed = seedOf(system.id);
  const day = Math.floor((t + 5.5 * HOUR) / DAY);
  const base = 99.1 + 0.9 * Math.abs(Math.sin(day * 2.3 + seed * 30));
  const since = scenarioSince(system);
  const kind = system.scenario?.kind;
  if (
    since !== null &&
    t > since &&
    (kind === "pcs-fault" || kind === "offline" || kind === "maintenance")
  )
    return Math.max(0, base * (1 - Math.min(1, (t - since) / DAY)));
  return base;
}

/** Everything known about a system at a moment. Missing data stays null; it is never invented. */
export function readSystem(system: BessSystem, t: number): Snapshot {
  const nothing = (comm: CommState): Snapshot => ({
    system,
    at: null,
    status: "offline",
    comm,
    bms: null,
    pcs: null,
    ems: null,
    hvac: null,
    quality: { bms: "unavailable", pcs: "unavailable", ems: "unavailable", hvac: "unavailable" },
  });
  if (!system.linked || t < commissionedAt(system)) return nothing("unavailable");

  const scenario = activeScenario(system, t);
  const at =
    scenario === "offline"
      ? (scenarioSince(system) ?? t) - 1
      : scenario === "delayed"
        ? t - 95_000
        : t;
  const reading = measure(system, at);
  const q: Quality = scenario === "offline" ? "stale" : scenario === "delayed" ? "delayed" : "good";
  const lost = scenario === "integration-error";
  return {
    system,
    at,
    ...reading,
    status: scenario === "offline" ? "offline" : reading.status,
    comm:
      scenario === "offline"
        ? "disconnected"
        : scenario === "delayed"
          ? "delayed"
          : lost
            ? "error"
            : "connected",
    ems: lost ? null : reading.ems,
    quality: { bms: q, pcs: q, ems: lost ? "unavailable" : q, hvac: q },
  };
}

export interface RackReading {
  rack: number;
  soc: number;
  volts: number;
  temp: number;
}

export function readRacks(snapshot: Snapshot): RackReading[] {
  const { system, bms } = snapshot;
  if (!bms) return [];
  const seed = seedOf(system.id);
  return Array.from({ length: system.racks }, (_, index) => {
    const drift = Math.sin(index * 12.9 + seed * 78) * 0.5 + Math.sin(index * 4.1) * 0.5;
    const outlier = bms.deltaMv > 50 && index === 3 ? -4.5 : 0;
    return {
      rack: index + 1,
      soc: clamp(bms.soc + drift * 1.3 + outlier, 0, 100),
      volts: bms.packV + drift * 1.8 + outlier * 1.4,
      temp: clamp(bms.temp + drift * bms.deltaT * 0.45, bms.cellTMin, bms.cellTMax),
    };
  });
}

export interface DeviceLink {
  device: string;
  protocol: string;
  state: CommState;
  last: number | null;
}

/** Communication statistics for one system. */
export function linkStats(snapshot: Snapshot, t: number) {
  const { system, comm, at } = snapshot;
  const seed = seedOf(system.id);
  const live = comm === "connected" || comm === "delayed" || comm === "error";
  const errorSince = scenarioSince(system);
  const device = (name: string, protocol: string, lost = false): DeviceLink => ({
    device: name,
    protocol,
    state: lost ? "error" : comm === "error" ? "connected" : comm,
    last: lost ? errorSince : at,
  });
  const lost = comm === "error";
  const errors: string[] = [];
  if (lost) errors.push(`EMS did not answer over ${system.transport}: request timed out`);
  if (comm === "disconnected") errors.push("Gateway stopped responding");
  if (comm === "delayed") errors.push("Messages are arriving more than 60 seconds late");
  return {
    latencyMs: live
      ? comm === "delayed"
        ? 4200 + wave(seed, t, 40_000) * 600
        : 48 + seed * 70 + wave(seed, t, 25_000) * 14
      : null,
    packetLoss: live ? (comm === "delayed" ? 7.8 : lost ? 2.6 : 0.08 + seed * 0.3) : null,
    missing: comm === "unavailable" ? null : lost ? 10 : comm === "disconnected" ? 46 : 0,
    errors,
    devices: [
      device("IoT gateway", system.transport),
      device("BMS", "Modbus TCP"),
      device("PCS", system.pcsProtocol),
      device("EMS", system.emsProtocol, lost),
      device("HVAC", "Modbus RTU"),
    ],
  };
}

export function roundTripEfficiency(pcsEfficiency: number) {
  return ((pcsEfficiency / 100) * BATTERY_LEG) ** 2 * 100;
}

/** Energy that can still be delivered to the grid above the reserve. */
export function availableKwh(snapshot: Snapshot) {
  const { bms, system, status } = snapshot;
  if (!bms || status === "faulted" || status === "maintenance" || status === "offline") return 0;
  return (
    (Math.max(0, bms.soc - RESERVE_SOC) / 100) *
    system.capacityKwh *
    (bms.soh / 100) *
    BATTERY_LEG *
    0.975
  );
}
