import { useEffect, useState } from "react";

// Launch Library 2 by The Space Devs, through this site's shared copy (api/launches.js). If that is
// missing or down, the page asks Launch Library itself: no key, 15 requests an hour per visitor.
// One answer is kept for 15 minutes between visits.
const SHARED = "/api/launches";
const DIRECT =
  "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=30&mode=detailed";
const STORE = "ad-astra-launches-v2";
const FRESH_MS = 15 * 60_000;

export type Precision = "time" | "day" | "month" | "quarter" | "year";

export type Launch = {
  id: string;
  mission: string;
  vehicle: string;
  /** who launches it */
  provider: string;
  status: string;
  statusId: number;
  /** T-0 in ms. Only an exact moment when `precision` is "time" */
  net: number;
  precision: Precision;
  /** the hour is known but not the minute */
  rough: boolean;
  pad: string;
  place: string;
  lat: number;
  lon: number;
  timeZone?: string;
  orbit?: string;
  about?: string;
  watch?: string;
};

type Saved = { at: number; launches: Launch[] };

/* eslint-disable @typescript-eslint/no-explicit-any */
function precisionOf(name = ""): Precision {
  if (/second|minute|hour/i.test(name)) return "time";
  if (/day|morning|afternoon/i.test(name)) return "day";
  if (/month/i.test(name)) return "month";
  if (/quarter/i.test(name)) return "quarter";
  return "year";
}

/** the short name when the full one would fill the line, such as CASC or JAXA */
function providerOf(p: any) {
  const name = String(p?.name ?? "");
  return name.length > 28 && p.abbrev ? String(p.abbrev) : name;
}

function webLink(url: unknown) {
  return typeof url === "string" && /^https:\/\//.test(url) ? url : undefined;
}

function toLaunch(r: any): Launch {
  const [rocket, mission] = String(r.name).split(" | ");
  const videos = [...(r.vid_urls ?? [])].sort((a: any, b: any) => (a.priority ?? 99) - (b.priority ?? 99));
  return {
    id: r.id,
    // a non-breaking hyphen keeps names such as 15-19 on one line
    mission: String(mission ?? r.mission?.name ?? rocket).replace(/(\w)-(?=\d)/g, "$1\u2011"),
    vehicle: r.rocket?.configuration?.name ?? rocket,
    provider: providerOf(r.launch_service_provider),
    status: r.status?.name ?? "To be confirmed",
    statusId: r.status?.id ?? 2,
    net: Date.parse(r.net),
    precision: precisionOf(r.net_precision?.name),
    rough: /hour/i.test(r.net_precision?.name ?? ""),
    pad: /unknown/i.test(r.pad?.name ?? "unknown") ? "Pad to be announced" : r.pad.name,
    place: String(r.pad?.location?.name ?? "").replace(/, USA$/, ""),
    lat: Number(r.pad?.latitude),
    lon: Number(r.pad?.longitude),
    timeZone: r.pad?.location?.timezone_name ?? undefined,
    orbit: r.mission?.orbit?.name ?? undefined,
    about: r.mission?.description?.split(/\r?\n/)[0] || undefined,
    watch: webLink(videos[0]?.url),
  };
}

function read(): Saved | null {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "null");
  } catch {
    return null;
  }
}

async function ask(url: string): Promise<{ at?: number; results: any[] }> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`The schedule answered ${r.status}`);
  const d = await r.json();
  if (!Array.isArray(d.results)) throw new Error("The schedule came back empty");
  return d;
}

let inFlight: Promise<Saved> | null = null;
function load(): Promise<Saved> {
  inFlight ??= ask(SHARED)
    .catch(() => ask(DIRECT))
    .then((d) => {
      const launches = d.results
        .map(toLaunch)
        .filter((l) => Number.isFinite(l.net) && Number.isFinite(l.lat) && Number.isFinite(l.lon));
      const saved = { at: Number(d.at) || Date.now(), launches };
      try {
        localStorage.setItem(STORE, JSON.stringify(saved));
      } catch {
        // private windows may refuse storage; the page still works from memory
      }
      return saved;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

// success, failure, partial failure, payload deployed
const DONE = new Set([3, 4, 7, 9]);
export const IN_FLIGHT = 6;
export const ON_HOLD = 5;

export function useLaunches() {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    let current = read();
    let triedAt = 0;
    if (current) setSaved(current);
    const refresh = () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - Math.max(current?.at ?? 0, triedAt) < FRESH_MS) return;
      triedAt = now;
      load().then(
        (s) => {
          current = s;
          if (!live) return;
          setSaved(s);
          setFailed(false);
        },
        () => live && setFailed(true),
      );
    };
    refresh();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      live = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const launches = saved?.launches.filter((l) => !DONE.has(l.statusId)) ?? [];
  return { launches, updatedAt: saved?.at, failed, loading: !saved && !failed };
}

/** The date in words, only as exact as the schedule really is */
export function when(l: Launch, timeZone?: string) {
  const f = (o: Intl.DateTimeFormatOptions, tz = "UTC") =>
    new Intl.DateTimeFormat("en-US", { ...o, timeZone: tz }).format(l.net);
  const year = f({ year: "numeric" });
  switch (l.precision) {
    case "time":
      return new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
        timeZone,
      }).format(l.net);
    case "day":
      return f({ month: "long", day: "numeric", year: "numeric" });
    case "month":
      return f({ month: "long", year: "numeric" });
    case "quarter":
      return `Q${Math.floor(new Date(l.net).getUTCMonth() / 3) + 1} ${year}`;
    default:
      return year;
  }
}
