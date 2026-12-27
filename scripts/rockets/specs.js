// Sizes are in meters, from the ground up. Stages: h height, r radius at the bottom, t radius at the top,
// c color, bands [height within the stage, thickness, color], text (runs up the side), flag, checks.
// These are simplified portraits for a small card, not engineering drawings.
const W = "#eef0f1";
const NAVY = "#1c2f66";
const K = "#121417";

const china = ({ name, H, r, r2 = r, fair, fairH, boost, fins = false, checks = false }) => {
  const s1 = (H - fairH) * 0.56;
  const s2 = (H - fairH) * 0.38;
  const n = (H - fairH) * 0.06;
  return {
    stages: [
      { h: s1, r, c: W, bands: [[s1 * 0.08, 0.35, NAVY], [s1 - 0.5, 0.5, NAVY]], text: "中国航天", color: NAVY, at: 0.62, size: 0.62 },
      { h: s2, r, t: r2, c: W, bands: [[s2 * 0.42, 0.25, NAVY], [s2 - 0.4, 0.4, NAVY]], label: name, color: NAVY, checks: checks && [0.6, "#8c2a20"] },
      { h: n, r: r2, t: fair, c: W },
      { h: fairH * 0.5, r: fair, c: W, flag: "cn" },
    ],
    nose: { h: fairH * 0.5, r: fair, c: W },
    boost,
    fins: fins && { h: 2.6, w: 1.3, c: W },
    engines: boost ? 2 : 4,
  };
};
const strap = (n, r, h) => ({ n, r, h, c: W, bands: [[h * 0.06, 0.3, NAVY], [h * 0.9, 0.25, NAVY]] });

const h3 = (srb) => ({
  stages: [
    { h: 1.6, r: 2.6, c: W },
    { h: 33, r: 2.6, c: "#dd9a2c", text: "JAPAN", color: K, at: 0.6, size: 0.5, bands: [[23, 1.4, W]] },
    { h: 4.6, r: 2.6, c: W, bands: [[4, 0.6, K]] },
    { h: 7, r: 2.6, c: "#dd9a2c" },
    { h: 1.3, r: 2.6, c: K },
    { h: 5, r: 2.6, c: W },
  ],
  nose: { h: 7.5, r: 2.6, c: W },
  boost: srb && { n: srb, r: 1.25, h: 14.6, c: W, bands: [[1, 0.3, "#b9bdc0"]] },
  engines: 3,
});

const ariane = (n) => ({
  stages: [
    { h: 2, r: 2.7, c: "#d9d6cd" },
    { h: 27, r: 2.7, c: "#ece6d8", text: "ariane 6", color: "#23408e", at: 0.52, size: 0.45 },
    { h: 4, r: 2.7, c: W },
    { h: 6.5, r: 2.7, c: "#ece6d8", bands: [[6, 0.3, "#c9c9c6"]] },
    { h: 9, r: 2.7, c: W, label: "esa", color: "#23408e" },
  ],
  nose: { h: 11, r: 2.7, c: W },
  boost: { n, r: 1.7, h: 21, c: W, bands: [[2, 0.25, "#b9bdc0"], [15, 0.25, "#b9bdc0"]] },
  engines: 1,
});

const vulcan = {
  stages: [
    { h: 33, r: 2.7, c: "#d8dadb", swoosh: "#c4202f" },
    { h: 3, r: 2.7, c: W, bands: [[0.1, 0.4, "#8d9296"]] },
    { h: 10, r: 2.7, c: W, label: "ULA", color: NAVY },
  ],
  nose: { h: 11, r: 2.7, c: W },
  boost: { n: 2, r: 0.8, h: 22, c: W },
  engines: 2,
};

const atlas = (top, boost) => ({
  stages: [
    { h: 2, r: 1.9, c: "#8b8f92" },
    { h: 30, r: 1.9, c: "#a4623a", bands: [[14, 0.25, "#7a4527"]] },
    { h: 4, r: 1.9, t: top ? 2.7 : 1.53, c: W },
    ...(top
      ? [{ h: 12, r: 2.7, c: W, label: "ULA", color: NAVY }]
      : [
          { h: 9.5, r: 1.53, c: W, bands: [[4, 0.2, "#b9bdc0"]] },
          { h: 1.6, r: 1.6, t: 2.25, c: "#d6d8d9" },
          { h: 1.8, r: 2.4, c: "#d6d8d9" },
          { h: 2.8, r: 2.28, c: W },
          { h: 2.5, r: 2.28, t: 0.95, c: "#e4e4e0", bands: [[0.5, 0.35, "#5d6266"]] },
          { h: 0.6, r: 0.7, t: 0.6, c: "#9a9ea1" },
        ]),
  ],
  nose: top ? { h: 10, r: 2.7, c: W } : null,
  boost,
  engines: 2,
});

export const specs = {
  electron: {
    stages: [
      { h: 12.1, r: 0.6, c: K, text: "ELECTRON", color: "#f2f3f3", at: 0.55, size: 0.7 },
      { h: 0.18, r: 0.61, c: "#c9cccd" },
      { h: 2.5, r: 0.6, c: K },
      { h: 0.4, r: 0.61, c: "#e4e6e6" },
      { h: 0.6, r: 0.6, c: K },
    ],
    nose: { h: 2.2, r: 0.6, c: K },
    engines: 9,
  },
  "vega-c": {
    stages: [
      { h: 0.8, r: 1.55, c: "#b7b6b0" },
      { h: 11.4, r: 1.7, c: "#eeece4", bands: [[0.6, 0.2, "#c3c1b8"], [10.8, 0.2, "#c3c1b8"]], label: "avio", color: "#1f3f8f" },
      { h: 1.6, r: 1.7, t: 1.2, c: "#e7e5dc" },
      { h: 6.6, r: 1.2, c: "#eeece4", text: "VEGA C", color: "#1f3f8f", at: 0.5, size: 0.36 },
      { h: 0.4, r: 1.25, c: "#c3c1b8" },
      { h: 3.4, r: 1.1, c: "#eeece4" },
      { h: 1.3, r: 1.1, t: 1.65, c: "#e7e5dc" },
      { h: 4, r: 1.65, c: "#eeece4", label: "esa", color: "#1f3f8f" },
    ],
    nose: { h: 5, r: 1.65, c: "#eeece4" },
    engines: 1,
  },
  "h3-30": h3(0),
  "h3-22": h3(2),
  "h3-24": h3(4),
  "long-march-12": china({ name: "CZ-12", H: 62, r: 1.9, fair: 2.6, fairH: 14 }),
  "long-march-2c": china({ name: "CZ-2C", H: 43, r: 1.675, fair: 1.675, fairH: 8, fins: true }),
  "long-march-2d": china({ name: "CZ-2D", H: 41, r: 1.675, fair: 1.675, fairH: 7, fins: true, checks: true }),
  "long-march-4b": china({ name: "CZ-4B", H: 44.1, r: 1.675, r2: 1.45, fair: 1.675, fairH: 8.5, fins: true }),
  "long-march-4c": china({ name: "CZ-4C", H: 45.8, r: 1.675, r2: 1.45, fair: 1.9, fairH: 9.5, fins: true }),
  "long-march-3b": china({ name: "CZ-3B", H: 56.3, r: 1.675, r2: 1.5, fair: 2, fairH: 9.5, boost: strap(4, 1.125, 16), fins: true }),
  "long-march-5": china({ name: "CZ-5", H: 56.9, r: 2.5, fair: 2.6, fairH: 14, boost: strap(4, 1.675, 27) }),
  "long-march-6": china({ name: "CZ-6", H: 29.3, r: 1.675, r2: 1.125, fair: 1.3, fairH: 6 }),
  "long-march-7": china({ name: "CZ-7", H: 53, r: 1.675, fair: 2.1, fairH: 12, boost: strap(4, 1.125, 27) }),
  "long-march-8": china({ name: "CZ-8", H: 50.3, r: 1.675, r2: 1.5, fair: 2.1, fairH: 10, boost: strap(2, 1.675, 26) }),
  "smart-dragon-3": china({ name: "SD-3", H: 32, r: 1.32, fair: 1.65, fairH: 9 }),
  "atlas-v-n22": atlas(false, { n: 2, r: 0.79, h: 18, c: W }),
  "atlas-v": atlas(true, { n: 4, r: 0.79, h: 18, c: W }),
  vulcan,
  kairos: {
    stages: [
      { h: 8.4, r: 0.675, c: W, text: "SPACE ONE", color: "#23293a", at: 0.55, size: 0.55 },
      { h: 0.12, r: 0.69, c: "#8e959b" },
      { h: 3.6, r: 0.675, c: W, bands: [[2, 0.1, "#8e959b"]] },
      { h: 0.5, r: 0.675, t: 0.78, c: W },
      { h: 2.3, r: 0.78, c: W },
    ],
    nose: { h: 3, r: 0.78, c: W, cone: true },
    engines: 1,
  },
  "ariane-62": ariane(2),
  "ariane-64": ariane(4),
  sslv: {
    stages: [
      { h: 1.2, r: 1.05, c: "#c9c6bd" },
      { h: 15.4, r: 1, c: W, text: "SSLV", color: "#22418c", at: 0.5, size: 0.7, checks: [0.88, "#9d3327"], bands: [[1, 0.3, "#22418c"]] },
      { h: 1.1, r: 1, c: W, checks: [0.5, "#9d3327"] },
      { h: 4.2, r: 1, c: W, bands: [[3.6, 0.35, "#22418c"]] },
      { h: 1, r: 1, t: 1.15, c: W },
      { h: 5.4, r: 1.15, c: W, flag: "in" },
    ],
    nose: { h: 4.4, r: 1.15, c: W },
    engines: 1,
  },
  "epsilon-s": {
    stages: [
      { h: 1, r: 1.35, c: "#8d9296" },
      { h: 11.3, r: 1.25, c: W, text: "EPSILON", color: "#23293a", at: 0.5, size: 0.48 },
      { h: 1, r: 1.25, c: "#c23a2c" },
      { h: 1.4, r: 1.25, c: W },
      { h: 4.2, r: 1.25, c: W, flag: "jp" },
    ],
    nose: { h: 5.6, r: 1.25, c: W },
    engines: 1,
  },
  "firefly-alpha": {
    stages: [
      { h: 18.6, r: 0.91, c: K, text: "FIREFLY", color: "#f2f3f3", at: 0.6, size: 0.65 },
      { h: 0.25, r: 0.93, c: "#c9cccd" },
      { h: 4.6, r: 0.91, c: K },
      { h: 0.5, r: 0.91, t: 1.1, c: "#cfd1d2" },
      { h: 2.5, r: 1.1, c: "#d9dbdc" },
    ],
    nose: { h: 3, r: 1.1, c: "#d9dbdc" },
    engines: 4,
  },
  "new-glenn": {
    stages: [
      { h: 7, r: 3.75, t: 3.5, c: "#2a2f35" },
      { h: 43, r: 3.5, c: W, text: "BLUE ORIGIN", color: "#1d5fd0", at: 0.5, size: 0.42 },
      { h: 7.5, r: 3.5, c: "#23272c" },
      { h: 17, r: 3.5, c: W, bands: [[0.6, 0.3, "#1d5fd0"]] },
      { h: 9, r: 3.5, c: W },
    ],
    nose: { h: 14, r: 3.5, c: W },
    fins: { h: 9, w: 3, c: "#2a2f35" },
    engines: 7,
  },
  "soyuz-2": {
    stages: [
      { h: 12, r: 1.03, c: "#878c86" },
      { h: 9, r: 1.03, t: 1.45, c: "#c5652d" },
      { h: 6, r: 1.45, t: 1.05, c: "#878c86" },
      { h: 1.4, r: 1.1, c: "#5a5f5c" },
      { h: 6.6, r: 1.33, c: "#878c86", bands: [[2.4, 2, "#c5652d"]] },
      { h: 0.9, r: 1.33, t: 1.85, c: W },
      { h: 4.8, r: 1.85, c: W },
    ],
    nose: { h: 5.6, r: 1.85, c: W },
    cones: { n: 4, h: 19, r: 1.3, c: "#878c86", c2: "#c5652d" },
    engines: 1,
  },
  pslv: {
    stages: [
      { h: 19.5, r: 1.4, c: W, bands: [[0.5, 4, "#a5352c"], [17, 2, "#a5352c"]] },
      { h: 11, r: 1.4, c: W, bands: [[3, 4, "#a5352c"], [9.4, 1.5, "#a5352c"]] },
      { h: 1, r: 1.4, t: 1.6, c: W },
      { h: 6, r: 1.6, c: W, flag: "in" },
    ],
    nose: { h: 4.5, r: 1.6, c: W },
    boost: { n: 6, r: 0.5, h: 12, c: W, bands: [[1, 2, "#a5352c"]] },
    engines: 1,
  },
  lvm3: {
    stages: [
      { h: 21, r: 2, c: "#d9d8d3", text: "LVM3", color: "#22418c", at: 0.75, size: 0.55 },
      { h: 9, r: 2, c: "#d9d8d3", bands: [[1, 0.6, "#8d9296"]] },
      { h: 1.6, r: 2, t: 2.5, c: W },
      { h: 5, r: 2.5, c: W, flag: "in" },
    ],
    nose: { h: 6, r: 2.5, c: W },
    boost: { n: 2, r: 1.6, h: 26, c: W, bands: [[2, 0.4, "#8d9296"], [18, 0.3, "#8d9296"]] },
    engines: 2,
  },
  // SpaceX, drawn for the Tron look only: the realistic one uses the pictures from the original app
  "falcon-9": {
    stages: [
      { h: 41, r: 1.83, c: W, text: "FALCON 9", at: 0.5, size: 0.55 },
      { h: 6, r: 1.83, c: K },
      { h: 9, r: 1.83, c: W },
      { h: 1, r: 1.83, t: 2.6, c: W },
      { h: 6.5, r: 2.6, c: W },
    ],
    nose: { h: 6.5, r: 2.6, c: W },
    engines: 9,
  },
  "falcon-heavy": {
    stages: [
      { h: 41, r: 1.83, c: W },
      { h: 6, r: 1.83, c: K },
      { h: 9, r: 1.83, c: W },
      { h: 1, r: 1.83, t: 2.6, c: W },
      { h: 6.5, r: 2.6, c: W },
    ],
    nose: { h: 6.5, r: 2.6, c: W },
    boost: { n: 2, r: 1.83, h: 46, c: W, bands: [[40, 0.4, K]] },
    engines: 9,
  },
  starship: {
    stages: [
      { h: 70, r: 4.5, c: "#c4c8cb", text: "STARSHIP", at: 0.5, size: 0.5 },
      { h: 2.5, r: 4.5, c: K },
      { h: 36, r: 4.5, c: "#c4c8cb" },
    ],
    nose: { h: 15, r: 4.5, c: "#c4c8cb" },
    fins: { h: 14, w: 4, c: "#c4c8cb", at: 73 },
    engines: 7,
  },
  // for anything not drawn yet: a plain rocket with no markings
  generic: {
    stages: [
      { h: 24, r: 1.7, c: "#cfd4d8", bands: [[23.4, 0.3, "#9aa2a8"]] },
      { h: 9, r: 1.7, c: "#cfd4d8", bands: [[8.6, 0.25, "#9aa2a8"]] },
      { h: 6, r: 1.7, c: "#cfd4d8" },
    ],
    nose: { h: 6, r: 1.7, c: "#cfd4d8" },
    engines: 3,
  },
};
