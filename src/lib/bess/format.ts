export function fmt(value: number | null | undefined, digits = 1) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const rounded = Number(value.toFixed(digits));
  return (rounded === 0 ? 0 : rounded).toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

const zone = "Asia/Kolkata";
const clock = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  timeZone: zone,
});
const stamp = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: zone,
});
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: zone });

export const fmtClock = (t: number | null) => (t === null ? "Never" : `${clock.format(t)} IST`);
export const fmtStamp = (t: number | null) => (t === null ? "Never" : `${stamp.format(t)} IST`);
export const fmtDate = (value: string) => date.format(Date.parse(`${value}T12:00:00+05:30`));

export const fmtCapacity = (kwh: number) =>
  kwh >= 1000 ? `${fmt(kwh / 1000, 1)} MWh` : `${fmt(kwh, 0)} kWh`;
export const fmtPower = (kw: number | null | undefined) =>
  kw === null || kw === undefined
    ? "—"
    : Math.abs(kw) >= 1000
      ? `${fmt(kw / 1000, 2)} MW`
      : `${fmt(kw, 0)} kW`;

export function fmtAge(ms: number) {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 2880) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} days ago`;
}
