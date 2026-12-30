import { z } from "zod";

import type { BessSystem, Chemistry, Transport } from "./types";

export const STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];
export const INSTALLATION_TYPES = [
  "Grid-scale",
  "Solar co-located",
  "Substation support",
  "Commercial and industrial",
  "Microgrid",
];
export const CHEMISTRIES = ["LFP", "NMC", "LTO", "Sodium-ion", "Other"];
export const TRANSPORTS = ["MQTT", "Modbus TCP", "Modbus RTU", "REST API"];
export const PROTOCOLS = ["Modbus TCP", "Modbus RTU", "IEC 61850", "CAN bus", "SunSpec"];

const text = (label: string, max = 120) =>
  z.string().trim().min(1, `Enter the ${label}.`).max(max, `Keep this under ${max} characters.`);
const number = (label: string, min: number, max: number, whole = false) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}.`)
    .refine((v) => Number.isFinite(Number(v)), "Enter a number.")
    .refine((v) => Number(v) >= min && Number(v) <= max, `Enter a value from ${min} to ${max}.`)
    .refine((v) => !whole || Number.isInteger(Number(v)), "Enter a whole number.");
const choice = (label: string) => z.string().min(1, `Choose the ${label}.`);

const today = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);

export const registrationSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9][A-Za-z0-9-]{3,23}$/, "Use 4 to 24 letters, numbers or hyphens."),
    name: text("system name"),
    organization: text("organization"),
    customer: text("customer name"),
    site: text("site name"),
    installationType: choice("installation type"),
    commissionedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the commissioning date.")
      .refine((v) => v <= today() && v >= "2005-01-01", "Choose a date up to today."),
    address: text("installation address", 300),
    state: choice("state"),
    district: text("district"),
    pin: z
      .string()
      .trim()
      .regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code."),

    batteryManufacturer: text("battery manufacturer"),
    batteryModel: text("battery model"),
    chemistry: choice("chemistry"),
    capacity: number("installed capacity", 0.01, 1_000_000),
    capacityUnit: z.enum(["MWh", "kWh"]),
    racks: number("number of racks", 1, 5000, true),
    modules: number("number of modules", 1, 100_000, true),
    nominalV: number("nominal voltage", 24, 2000),
    maxV: number("maximum voltage", 24, 2000),
    minV: number("minimum voltage", 24, 2000),
    chargeKw: number("rated charge power", 1, 1_000_000),
    dischargeKw: number("rated discharge power", 1, 1_000_000),
    cycleLife: number("expected cycle life", 100, 50_000, true),

    pcsManufacturer: text("PCS manufacturer"),
    pcsModel: text("PCS model"),
    pcsRating: number("PCS rating", 0.01, 1_000_000),
    pcsRatingUnit: z.enum(["MW", "kW"]),
    acV: number("AC voltage", 100, 40_000),
    ratedHz: choice("rated frequency"),
    pcsUnits: number("number of PCS units", 1, 1000, true),
    pcsProtocol: choice("protocol"),

    emsManufacturer: text("EMS manufacturer"),
    emsModel: text("EMS model"),
    gatewayId: text("gateway ID", 60),
    serial: text("device serial number", 60),
    emsProtocol: choice("protocol"),
    transport: choice("connection method"),
    endpoint: text("IP address or gateway identifier", 120).regex(
      /^[A-Za-z0-9.:_-]+$/,
      "Enter only an address or identifier, without a login or password.",
    ),
    intervalSec: number("data interval", 1, 3600, true),

    lat: number("latitude", -90, 90),
    lng: number("longitude", -180, 180),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (Number(v.minV) >= Number(v.nominalV)) issue("minV", "Must be below the nominal voltage.");
    if (Number(v.maxV) <= Number(v.nominalV)) issue("maxV", "Must be above the nominal voltage.");
    if (Number(v.modules) < Number(v.racks)) issue("modules", "Must be at least one per rack.");
  });

export type Registration = z.infer<typeof registrationSchema>;

export const EMPTY_REGISTRATION: Registration = {
  id: "",
  name: "",
  organization: "",
  customer: "",
  site: "",
  installationType: "",
  commissionedOn: "",
  address: "",
  state: "",
  district: "",
  pin: "",
  batteryManufacturer: "",
  batteryModel: "",
  chemistry: "",
  capacity: "",
  capacityUnit: "MWh",
  racks: "",
  modules: "",
  nominalV: "",
  maxV: "",
  minV: "",
  chargeKw: "",
  dischargeKw: "",
  cycleLife: "",
  pcsManufacturer: "",
  pcsModel: "",
  pcsRating: "",
  pcsRatingUnit: "MW",
  acV: "",
  ratedHz: "50",
  pcsUnits: "",
  pcsProtocol: "",
  emsManufacturer: "",
  emsModel: "",
  gatewayId: "",
  serial: "",
  emsProtocol: "",
  transport: "",
  endpoint: "",
  intervalSec: "5",
  lat: "",
  lng: "",
};

export function exampleRegistration(taken: string[]): Registration {
  let next = 101;
  while (taken.includes(`EG-TG-${next}`)) next += 1;
  return {
    ...EMPTY_REGISTRATION,
    id: `EG-TG-${next}`,
    name: "Shamshabad Energy Hub",
    organization: "Deccan Grid Services",
    customer: "Musi Logistics Park",
    site: "Shamshabad Logistics Park",
    installationType: "Commercial and industrial",
    commissionedOn: "2025-03-12",
    address: "Airport Service Road, Shamshabad",
    state: "Telangana",
    district: "Ranga Reddy",
    pin: "501218",
    batteryManufacturer: "Aranya Energy Cells",
    batteryModel: "AEC-L314",
    chemistry: "LFP",
    capacity: "12",
    racks: "32",
    modules: "256",
    nominalV: "1228",
    maxV: "1400",
    minV: "1050",
    chargeKw: "4000",
    dischargeKw: "4000",
    cycleLife: "8000",
    pcsManufacturer: "Meridian Power Conversion",
    pcsModel: "MPC-2500",
    pcsRating: "5",
    acV: "690",
    pcsUnits: "2",
    pcsProtocol: "Modbus TCP",
    emsManufacturer: "ENERGYGRID",
    emsModel: "EG-Dispatch 2",
    gatewayId: `EG-GW-${2000 + next}`,
    serial: `EGX25${90000 + next}`,
    emsProtocol: "IEC 61850",
    transport: "MQTT",
    endpoint: "gateway-hub.site.local",
    lat: "17.2403",
    lng: "78.4294",
  };
}

/** Checks between sections that a single field cannot catch. */
export function verifyConfiguration(v: Registration, taken: string[]) {
  const kwh = Number(v.capacity) * (v.capacityUnit === "MWh" ? 1000 : 1);
  const kw = Number(v.pcsRating) * (v.pcsRatingUnit === "MW" ? 1000 : 1);
  const peak = Math.max(Number(v.chargeKw), Number(v.dischargeKw));
  return [
    { label: "System ID is not already in use", ok: !taken.includes(v.id.trim().toUpperCase()) },
    { label: "All required details are complete", ok: registrationSchema.safeParse(v).success },
    { label: "PCS rating covers the battery's rated power", ok: kw >= peak },
    { label: "Rated power suits the capacity (4C or lower)", ok: peak <= kwh * 4 },
    { label: "Map location is set", ok: v.lat !== "" && v.lng !== "" },
  ];
}

export function toSystem(v: Registration, linked: boolean): BessSystem {
  const { capacity, capacityUnit, pcsRating, pcsRatingUnit, ...rest } = v;
  return {
    ...rest,
    id: v.id.trim().toUpperCase(),
    chemistry: v.chemistry as Chemistry,
    transport: v.transport as Transport,
    capacityKwh: Number(capacity) * (capacityUnit === "MWh" ? 1000 : 1),
    pcsRatingKw: Number(pcsRating) * (pcsRatingUnit === "MW" ? 1000 : 1),
    racks: Number(v.racks),
    modules: Number(v.modules),
    nominalV: Number(v.nominalV),
    maxV: Number(v.maxV),
    minV: Number(v.minV),
    chargeKw: Number(v.chargeKw),
    dischargeKw: Number(v.dischargeKw),
    cycleLife: Number(v.cycleLife),
    acV: Number(v.acV),
    ratedHz: Number(v.ratedHz),
    pcsUnits: Number(v.pcsUnits),
    intervalSec: Number(v.intervalSec),
    lat: Number(v.lat),
    lng: Number(v.lng),
    registeredAt: Date.now(),
    linked,
    demo: false,
  };
}
