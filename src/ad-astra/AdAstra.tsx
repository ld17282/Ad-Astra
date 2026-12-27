"use client";

import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import "./ad-astra.css";
import type { Look } from "./Globe";
import { IN_FLIGHT, ON_HOLD, useLaunches, when, type Launch } from "./launches";
import { Wordmark } from "./Wordmark";

const Globe = lazy(() => import("./Globe"));

/** Without WebGL the countdown still works, just with no globe behind it */
class GlobeGuard extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(Date.now());
      t = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    tick();
    return () => clearTimeout(t);
  }, []);
  return now;
}

function Countdown({ launch }: { launch: Launch }) {
  const now = useNow();
  if (launch.precision !== "time")
    return (
      <div className="aa-tbd">
        <strong>{when(launch)}</strong>
        <span>No exact time yet. The countdown starts once there is one.</span>
      </div>
    );
  const past = now >= launch.net;
  const s = Math.floor(Math.abs(launch.net - now) / 1000);
  const parts: [string, number][] = [
    ["Days", Math.floor(s / 86400)],
    ["Hours", Math.floor(s / 3600) % 24],
    ["Minutes", Math.floor(s / 60) % 60],
    ["Seconds", s % 60],
  ];
  const lead =
    launch.statusId === ON_HOLD
      ? "On hold"
      : launch.statusId === IN_FLIGHT
        ? "In flight, time since liftoff"
        : past
          ? "Past its planned liftoff, waiting for news"
          : launch.rough
            ? "Liftoff in about"
            : "Liftoff in";
  return (
    <div className="aa-count" role="timer" aria-label={`${lead}: ${parts.map(([n, v]) => `${v} ${n}`).join(", ")}`}>
      <p aria-hidden>{lead}</p>
      <div aria-hidden>
        {parts.map(([name, value]) => (
          <span key={name}>
            <b>
              {[...String(value).padStart(2, "0")].map((d, i) => (
                <u key={i}>{d}</u>
              ))}
            </b>
            <i>{name}</i>
          </span>
        ))}
      </div>
    </div>
  );
}

/** "Sun-Synchronous Orbit" as it reads inside a sentence */
function orbitText(orbit?: string) {
  if (!orbit || !/orbit$/i.test(orbit)) return "";
  return `, to ${orbit.toLowerCase().replace("earth", "Earth").replace(/^sun/, "Sun")}`;
}

// the names of the pictures in rockets/, tried in order against the vehicle's name
const ROCKETS: [RegExp, string][] = [
  [/falcon heavy/i, "falcon-heavy"],
  [/falcon 9/i, "falcon-9"],
  [/starship/i, "starship"],
  [/^electron/i, "electron"],
  [/vega.?c/i, "vega-c"],
  [/^h3-24/i, "h3-24"],
  [/^h3-22/i, "h3-22"],
  [/^h3/i, "h3-30"],
  [/atlas v n22/i, "atlas-v-n22"],
  [/atlas v/i, "atlas-v"],
  [/vulcan/i, "vulcan"],
  [/kairos/i, "kairos"],
  [/ariane 64/i, "ariane-64"],
  [/ariane 6/i, "ariane-62"],
  [/sslv/i, "sslv"],
  [/epsilon/i, "epsilon-s"],
  [/firefly alpha/i, "firefly-alpha"],
  [/new glenn/i, "new-glenn"],
  [/soyuz.?2/i, "soyuz-2"],
  [/pslv/i, "pslv"],
  [/lvm.?3/i, "lvm3"],
  [/(smart dragon|jielong).?3/i, "smart-dragon-3"],
  [/long march 2c/i, "long-march-2c"],
  [/long march 2d/i, "long-march-2d"],
  [/long march 3b/i, "long-march-3b"],
  [/long march 4b/i, "long-march-4b"],
  [/long march 4c/i, "long-march-4c"],
  [/long march 5$/i, "long-march-5"],
  [/long march 6$/i, "long-march-6"],
  [/long march 7$/i, "long-march-7"],
  [/long march 8$/i, "long-march-8"],
  [/long march 12$/i, "long-march-12"],
];
/** a plain rocket stands in for vehicles that have no picture yet, never another vehicle's */
const rocketArt = (vehicle: string) => ROCKETS.find(([name]) => name.test(vehicle.trim()))?.[1] ?? "generic";

const LOOK_KEY = "ad-astra-look";
function savedLook(): Look | undefined {
  try {
    const saved = localStorage.getItem(LOOK_KEY);
    return saved === "tron" || saved === "real" ? saved : undefined;
  } catch {
    return undefined;
  }
}

/** Short date for a tile: day and month when known, otherwise the month, quarter or year */
function shortDate(l: Launch): [string, string] {
  const tz = l.precision === "time" ? undefined : "UTC";
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { ...o, timeZone: tz }).format(l.net);
  if (l.precision === "time" || l.precision === "day") return [f({ month: "short" }), f({ day: "numeric" })];
  if (l.precision === "month") return [f({ month: "short" }), `’${f({ year: "2-digit" })}`];
  if (l.precision === "quarter") return [when(l).slice(0, 2), `’${f({ year: "2-digit" })}`];
  return [f({ year: "numeric" }), ""];
}

/** The row of tiles. Swipe or scroll it sideways, or use the arrows */
function Upcoming({
  launches,
  picked,
  onPick,
  art,
  children,
}: {
  launches: Launch[];
  picked?: Launch;
  onPick: (id: string) => void;
  /** folder of the rocket pictures */
  art: string;
  children?: ReactNode;
}) {
  const row = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => {
      const start = el.scrollLeft < 4;
      const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 4;
      setEnds((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    check();
    el.addEventListener("scroll", check, { passive: true });
    const o = new ResizeObserver(check);
    o.observe(el);
    return () => {
      el.removeEventListener("scroll", check);
      o.disconnect();
    };
  }, [launches.length]);

  const move = (way: 1 | -1) => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.current?.scrollBy({ left: way * row.current.clientWidth * 0.75, behavior: calm ? "auto" : "smooth" });
  };

  return (
    <nav className="aa-next" aria-label="Upcoming launches">
      <div className="aa-next-head">
        <p>Upcoming launches</p>
        {children}
        <button type="button" aria-label="Earlier launches" disabled={ends.start} onClick={() => move(-1)}>
          <Arrow flip />
        </button>
        <button type="button" aria-label="Later launches" disabled={ends.end} onClick={() => move(1)}>
          <Arrow />
        </button>
      </div>
      <ul ref={row}>
        {launches.map((l) => {
          const [a, b] = shortDate(l);
          return (
            <li key={l.id}>
              <button type="button" aria-pressed={l === picked} onClick={() => onPick(l.id)}>
                <span className="aa-date">
                  {a} <b>{b}</b>
                </span>
                <span className="aa-name">{l.mission}</span>
                <span className="aa-veh">{l.vehicle}</span>
                <span className="aa-veh">{l.provider}</span>
                <img src={`${art}/${rocketArt(l.vehicle)}.webp`} alt="" decoding="async" />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="aa-choice" role="group" aria-label={label}>
      <span>{label}</span>
      {(Object.keys(options) as T[]).map((k) => (
        <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>
          {options[k]}
        </button>
      ))}
    </div>
  );
}

function Arrow({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M4 10h12M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export type AdAstraProps = {
  /** folder that holds the textures */
  assets?: string;
  /** a rounded panel inside a page, instead of the full screen */
  inset?: boolean;
  /** the look for a first visit; after that, the visitor's last choice */
  look?: Look;
};

export function AdAstra({ assets = "/ad-astra", inset = false, look: first = "tron" }: AdAstraProps) {
  const { launches, updatedAt, failed, loading } = useLaunches();
  const [picked, setPicked] = useState<string>();
  const [light, setLight] = useState<"now" | "liftoff">("now");

  const [look, setLook] = useState<Look>(() => savedLook() ?? first);
  const chooseLook = (next: Look) => {
    setLook(next);
    try {
      localStorage.setItem(LOOK_KEY, next);
    } catch {
      // private browsing: the choice lasts for this visit only
    }
  };
  const section = useRef<HTMLElement>(null);
  const pick = (id: string) => {
    setPicked(id);
    // on a phone the globe is above the tiles, so bring it back into view
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (matchMedia("(max-width: 899px)").matches)
      section.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  };

  const launch = launches.find((l) => l.id === picked) ?? launches[0];
  const timed = launch?.precision === "time";
  const isNext = launch && launch === launches[0];

  return (
    <section ref={section} className={`aa ${inset ? "aa-inset" : ""}`} data-look={look} aria-label="Ad Astra, live rocket launch countdown">
      <GlobeGuard>
        <Suspense fallback={null}>
          <Globe look={look} launch={launch} lightAt={timed && light === "liftoff" ? launch.net : undefined} assets={assets} still={false} />
        </Suspense>
      </GlobeGuard>

      <div className="aa-ui">
        <Wordmark className="aa-logo" />
        <Choice label="Look" value={look} onChange={chooseLook} options={{ tron: "Tron", real: "Realistic" }} />

        <div className="aa-main">
          {launch ? (
            <>
              <p className="aa-kicker">{isNext ? "Next launch" : "Upcoming launch"}</p>
              <h2>{launch.mission}</h2>
              <p className="aa-sub">
                {launch.vehicle} by {launch.provider}
                {orbitText(launch.orbit)}
              </p>
              <Countdown key={launch.id} launch={launch} />
              {timed && (
                <dl className="aa-facts">
                  <div>
                    <dt>Your time</dt>
                    <dd>{when(launch)}</dd>
                  </div>
                  {launch.timeZone && (
                    <div>
                      <dt>At the pad</dt>
                      <dd>{when(launch, launch.timeZone)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Status</dt>
                    <dd>{launch.status}</dd>
                  </div>
                </dl>
              )}
              {launch.watch && (
                <a className="aa-btn" href={launch.watch} target="_blank" rel="noreferrer">
                  Watch the launch
                </a>
              )}
            </>
          ) : (
            <p className="aa-note" role="status">
              {loading
                ? "Checking the launch schedule…"
                : failed
                  ? "The launch schedule can’t be reached right now. This page will try again by itself."
                  : "No launches are on the schedule right now."}
            </p>
          )}
        </div>

        {launches.length > 0 && (
          <Upcoming launches={launches} picked={launch} onPick={pick} art={`${assets}/rockets/${look}`}>
            {timed && (
              <Choice label="Sunlight" value={light} onChange={setLight} options={{ now: "Now", liftoff: "At liftoff" }} />
            )}
          </Upcoming>
        )}

        <p className="aa-credit">
          Launch data from{" "}
          <a href="https://thespacedevs.com" target="_blank" rel="noreferrer">
            The Space Devs
          </a>
          {updatedAt && (
            <>
              , checked {new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(updatedAt)}
              {failed && " (couldn’t refresh since)"}
            </>
          )}
          .
        </p>
      </div>
    </section>
  );
}
