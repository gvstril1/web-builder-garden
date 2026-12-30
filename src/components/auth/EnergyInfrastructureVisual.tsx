import { Pause, Play } from "lucide-react";
import { useState } from "react";

import bessSunrise from "@/assets/bess-sunrise.webp.asset.json";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * Overlay coordinates are pixels of the 1104x1472 photograph. The image and the
 * SVG crop identically, so nodes stay pinned to the containers and pylons.
 */
const VIEW_BOX = "0 0 1104 1472";

const HUB = { x: 640, y: 165 };

const SITES = [
  { x: 325, y: 290, link: "M325 290 C 335 205 490 165 640 165" },
  { x: 423, y: 350, link: "M423 350 C 432 250 540 195 640 165" },
  { x: 473, y: 383, link: "M473 383 C 486 290 575 235 640 165" },
  { x: 533, y: 427, link: "M533 427 C 552 330 615 270 640 165" },
];

const PYLONS = [
  { x: 928, y: 267, link: "M640 165 C 750 160 880 185 928 267" },
  { x: 722, y: 359, link: "M640 165 C 672 235 715 280 722 359" },
  { x: 657, y: 389, link: "M640 165 C 640 240 655 310 657 389" },
];

const ROOF_LINE = "M232 228 L325 290 L423 350 L473 383 L506 405 L533 427 L600 463 L658 489";

const VANISH = { x: 660, y: 500 };
const GROUND_RAYS = [-1500, -850, -350, 60, 420, 780, 1180, 1650, 2300];
const GROUND_ROWS = [560, 606, 668, 750, 858, 1000, 1180];
const LIVE_RAYS = [60, 780, 1650];

const MOTES = [
  [180, 760, 0],
  [290, 880, 3.1],
  [410, 700, 6.4],
  [505, 840, 1.7],
  [610, 640, 8.2],
  [690, 910, 4.5],
  [770, 720, 9.6],
  [860, 830, 2.4],
  [950, 690, 7.3],
  [1020, 900, 5.2],
] as const;

function EnergyScene({ simplified = false }: { simplified?: boolean }) {
  // On phones the logo sits where the hub would be, so only the storage row is wired.
  const nodes = simplified ? SITES : [...SITES, ...PYLONS];
  const links = simplified ? [] : nodes;

  return (
    <>
      <img
        src={bessSunrise.url}
        width={1104}
        height={1472}
        alt="Row of battery energy storage containers beside solar panels and transmission towers at sunrise"
        fetchPriority="high"
        className="absolute inset-0 size-full object-cover object-top"
      />
      <div className="absolute inset-0 bg-linear-to-b from-charcoal/75 via-charcoal/20 via-45% to-charcoal/60" />
      <svg
        viewBox={VIEW_BOX}
        preserveAspectRatio="xMidYMin slice"
        fill="none"
        aria-hidden="true"
        className="absolute inset-0 size-full"
      >
        {/* Rendered once per page: duplicate ids would resolve to the hidden copy. */}
        {!simplified && (
          <defs>
            {/* Open ground only: keeps the grid off the containers and solar panels. */}
            <clipPath id="ground-clip">
              <path d="M660 500 L340 668 L238 702 L0 706 V1472 H1104 V650 Z" />
            </clipPath>
            <linearGradient
              id="ground-fade"
              x1="0"
              y1="500"
              x2="0"
              y2="1300"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor="white" stopOpacity="0" />
              <stop offset="0.3" stopColor="white" stopOpacity="0.55" />
              <stop offset="1" stopColor="white" stopOpacity="0.15" />
            </linearGradient>
            <mask
              id="ground-mask"
              maskUnits="userSpaceOnUse"
              x="0"
              y="500"
              width="1104"
              height="972"
            >
              <rect x="0" y="500" width="1104" height="972" fill="url(#ground-fade)" />
            </mask>
            <radialGradient id="hub-glow">
              <stop offset="0" className="[stop-color:var(--gold)]" stopOpacity="0.55" />
              <stop offset="1" className="[stop-color:var(--gold)]" stopOpacity="0" />
            </radialGradient>
          </defs>
        )}

        {!simplified && (
          <g clipPath="url(#ground-clip)">
            <g mask="url(#ground-mask)" className="stroke-gold" strokeWidth={1.2}>
              {GROUND_RAYS.map((x) => (
                <path key={x} d={`M${VANISH.x} ${VANISH.y} L${x} 1472`} />
              ))}
              {GROUND_ROWS.map((y) => (
                <path key={y} d={`M0 ${y}H1104`} strokeOpacity={0.6} />
              ))}
              {LIVE_RAYS.map((x, i) => (
                <path
                  key={x}
                  d={`M${x} 1472 L${VANISH.x} ${VANISH.y}`}
                  pathLength={100}
                  strokeWidth={4}
                  className="energy-pulse"
                  style={{ animationDuration: "9s", animationDelay: `${i * -3}s` }}
                />
              ))}
            </g>
          </g>
        )}

        <path d={ROOF_LINE} className="stroke-gold" strokeWidth={2} strokeOpacity={0.8} />
        <path
          d={ROOF_LINE}
          pathLength={100}
          className="energy-pulse stroke-ivory"
          strokeWidth={4}
          strokeLinecap="round"
        />

        {links.map(({ link }, i) => (
          <g key={link}>
            <path d={link} className="stroke-ivory" strokeWidth={1.5} strokeOpacity={0.5} />
            <path
              d={link}
              pathLength={100}
              className="energy-pulse stroke-ivory"
              strokeWidth={3.5}
              strokeLinecap="round"
              style={{ animationDelay: `${i * -1.3}s` }}
            />
          </g>
        ))}

        {nodes.map(({ x, y }, i) => (
          <g key={`${x}-${y}`}>
            <circle
              cx={x}
              cy={y}
              r={13}
              className="energy-node stroke-gold"
              strokeWidth={1.5}
              style={{ animationDelay: `${i * -0.6}s` }}
            />
            <circle cx={x} cy={y} r={5} className="fill-ivory" />
          </g>
        ))}

        {!simplified && (
          <g className="fill-ivory font-sans" fontSize={17} fontWeight={500}>
            <text x={347} y={292}>
              BESS 01
            </text>
            <text x={403} y={378} textAnchor="end">
              BESS 02
            </text>
          </g>
        )}

        {!simplified && (
          <>
            <circle cx={HUB.x} cy={HUB.y} r={120} fill="url(#hub-glow)" />
            <circle
              cx={HUB.x}
              cy={HUB.y}
              r={40}
              className="fill-charcoal stroke-gold"
              strokeWidth={2}
            />
            <g
              transform={`translate(${HUB.x - 24} ${HUB.y - 24})`}
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                className="stroke-gold"
                d="M20 4.5h8M12 26V14a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v1M36 23v15a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4v-4"
              />
              <path className="stroke-ivory" d="M5 30h14l10-11h14" />
            </g>
          </>
        )}

        {!simplified &&
          MOTES.map(([x, y, delay]) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r={3}
              className="energy-mote fill-gold opacity-0"
              style={{ animationDelay: `${-delay}s` }}
            />
          ))}
      </svg>
    </>
  );
}

function StorageBar() {
  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={cn("h-1.5 flex-1", i < 8 ? "bg-gold" : "bg-sage/20")} />
      ))}
    </span>
  );
}

function AvailabilityBar() {
  return (
    <span className="block h-1.5 bg-sage/20" aria-hidden="true">
      <span className="block h-full w-[98.7%] bg-sage" />
    </span>
  );
}

function SystemsTicks() {
  return (
    <span className="flex h-1.5 items-center justify-between" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="size-1 rounded-full bg-gold" />
      ))}
    </span>
  );
}

function StatusLine() {
  return (
    <span className="flex h-1.5 items-center gap-2" aria-hidden="true">
      <span className="energy-node size-1.5 rounded-full bg-sage" />
      <span className="h-px flex-1 bg-sage/40" />
    </span>
  );
}

const TELEMETRY = [
  { label: "Total Storage", value: "248.6", unit: "MWh", graphic: <StorageBar /> },
  { label: "Fleet Availability", value: "98.7", unit: "%", graphic: <AvailabilityBar /> },
  { label: "Connected Systems", value: "126", unit: "", graphic: <SystemsTicks /> },
  { label: "Grid Status", value: "Operational", unit: "", graphic: <StatusLine /> },
];

function TelemetryPanels() {
  return (
    <figure>
      <dl className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        {TELEMETRY.map(({ label, value, unit, graphic }) => (
          <div
            key={label}
            className="rounded-md border border-sage/20 bg-charcoal/60 p-3.5 backdrop-blur-md transition-colors duration-300 hover:border-gold/60"
          >
            <dt className="text-xs text-sage">{label}</dt>
            <dd className="mt-2">
              <span className="font-display text-xl font-medium tabular-nums text-ivory">
                {value}
              </span>
              {unit && <span className="ml-1 text-xs text-sage">{unit}</span>}
              <span className="mt-3 block">{graphic}</span>
            </dd>
          </div>
        ))}
      </dl>
      <figcaption className="mt-3 text-xs text-sage">
        Illustrative demo information. Figures are not live readings.
      </figcaption>
    </figure>
  );
}

/** Full-height panel for tablet and desktop. */
export function EnergyInfrastructureVisual({ className }: { className?: string }) {
  const [paused, setPaused] = useState(false);

  return (
    <aside
      aria-label="ENERGYGRID energy network illustration"
      className={cn("overflow-hidden bg-charcoal", paused && "motion-paused", className)}
    >
      <EnergyScene />
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-charcoal via-charcoal/75 via-45% to-transparent" />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play animation" : "Pause animation"}
        className="absolute right-5 top-5 bg-charcoal/50 text-ivory backdrop-blur-sm"
      >
        {paused ? <Play /> : <Pause />}
      </Button>
      <div className="absolute inset-x-0 bottom-0 space-y-7 p-6 lg:p-10">
        <p className="font-wide text-2xl font-medium leading-tight text-ivory lg:text-3xl xl:text-4xl">
          Intelligent Energy.
          <br />
          <span className="text-gold">Connected Infrastructure.</span>
        </p>
        <TelemetryPanels />
      </div>
    </aside>
  );
}

/** Short illustration behind the logo on phones, framed on the container row. */
export function EnergyInfrastructureBand({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden", className)}>
      <div className="absolute inset-x-0 top-0 aspect-[3/4] -translate-y-[6%]">
        <EnergyScene simplified />
      </div>
      <div className="absolute inset-0 bg-linear-to-b from-background/70 via-background/10 to-background" />
    </div>
  );
}
