export type Chemistry = "LFP" | "NMC" | "LTO" | "Sodium-ion" | "Other";
export type Transport = "MQTT" | "Modbus TCP" | "Modbus RTU" | "REST API";

/** Simulated condition used to demonstrate how the platform reacts. */
export type ScenarioKind =
  | "hvac-fault"
  | "pcs-fault"
  | "offline"
  | "maintenance"
  | "delayed"
  | "integration-error"
  | "imbalance";

export interface BessSystem {
  id: string;
  name: string;
  organization: string;
  customer: string;
  site: string;
  installationType: string;
  commissionedOn: string;
  address: string;
  state: string;
  district: string;
  pin: string;

  batteryManufacturer: string;
  batteryModel: string;
  chemistry: Chemistry;
  capacityKwh: number;
  racks: number;
  modules: number;
  nominalV: number;
  maxV: number;
  minV: number;
  chargeKw: number;
  dischargeKw: number;
  cycleLife: number;

  pcsManufacturer: string;
  pcsModel: string;
  pcsRatingKw: number;
  acV: number;
  ratedHz: number;
  pcsUnits: number;
  pcsProtocol: string;

  emsManufacturer: string;
  emsModel: string;
  gatewayId: string;
  serial: string;
  emsProtocol: string;
  transport: Transport;
  endpoint: string;
  intervalSec: number;

  lat: number;
  lng: number;

  registeredAt: number;
  /** A (simulated) connection test has succeeded. Without it there is no telemetry. */
  linked: boolean;
  /** Part of the built-in demo fleet rather than registered by the administrator. */
  demo: boolean;
  climateOffset?: number;
  scenario?: { kind: ScenarioKind; hoursAgo: number };
}

export type OperationalStatus =
  "charging" | "discharging" | "idle" | "faulted" | "maintenance" | "offline";
export type Health = "healthy" | "warning" | "critical" | "offline";
export type CommState = "connected" | "delayed" | "disconnected" | "unavailable" | "error";
export type Quality = "good" | "delayed" | "stale" | "unavailable";

export interface BmsReading {
  soc: number;
  soh: number;
  packV: number;
  packA: number;
  /** Battery-side power. Positive discharges, negative charges. */
  powerKw: number;
  remainingKwh: number;
  temp: number;
  cellVMax: number;
  cellVMin: number;
  cellTMax: number;
  cellTMin: number;
  deltaMv: number;
  deltaT: number;
  cycles: number;
  protection: "Normal" | "Warning" | "Tripped";
}

export interface PcsReading {
  acV: number;
  acA: number;
  dcV: number;
  dcA: number;
  activeKw: number;
  reactiveKvar: number;
  apparentKva: number;
  powerFactor: number | null;
  hz: number;
  efficiency: number | null;
  mode: string;
  temp: number;
  fault: string | null;
}

export interface EmsReading {
  chargeCmdKw: number;
  dischargeCmdKw: number;
  setpointKw: number;
  mode: string;
  importKw: number;
  exportKw: number;
  solarKw: number;
  loadKw: number;
  dispatch: string;
  availability: number;
}

export interface HvacReading {
  internal: number;
  external: number;
  humidity: number;
  status: "Running" | "Standby" | "Fault";
  cooling: string;
  ventilation: string;
  alarm: string | null;
}

export interface Snapshot {
  system: BessSystem;
  /** Time the readings were taken; null when the system has never reported. */
  at: number | null;
  status: OperationalStatus;
  comm: CommState;
  bms: BmsReading | null;
  pcs: PcsReading | null;
  ems: EmsReading | null;
  hvac: HvacReading | null;
  quality: { bms: Quality; pcs: Quality; ems: Quality; hvac: Quality };
}
