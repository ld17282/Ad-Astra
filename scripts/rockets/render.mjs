// Draws every rocket in specs.js into public/ad-astra/rockets.
// Needs playwright and sharp, and the dev server running:  TOOLS=/folder/that/has/them node scripts/rockets/render.mjs
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const need = createRequire((process.env.TOOLS ?? root) + "/package.json");
const { chromium } = need("playwright");
const sharp = need("sharp");
const opts = { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] };
const browser = await chromium.launch(opts).catch(() => chromium.launch({ ...opts, channel: "chrome" }));
const page = await browser.newPage();
page.on("pageerror", (e) => console.error(String(e)));
await page.goto("http://localhost:3400/scripts/rockets/index.html");
await page.waitForFunction(() => document.title === "ready");
const looks = { real: await page.evaluate(() => window.shots("real")), tron: await page.evaluate(() => window.shots("tron")) };
await browser.close();
const out = `${root}public/ad-astra/rockets`;
mkdirSync(`${out}/real`, { recursive: true });
mkdirSync(`${out}/tron`, { recursive: true });
await Promise.all(
  Object.entries(looks).flatMap(([look, shots]) =>
    Object.entries(shots).map(([name, url]) =>
      sharp(Buffer.from(url.split(",")[1], "base64")).resize({ height: 640 }).webp({ quality: 88 }).toFile(`${out}/${look}/${name}.webp`),
    ),
  ),
);
// the pictures from the original app
for (const [from, to] of [["Falcon9", "falcon-9"], ["FalconHeavy", "falcon-heavy"], ["SuperHeavy", "starship"]])
  await sharp(`${root}src/client/assets/vehicles/${from}.png`).trim().resize({ height: 640 }).webp({ quality: 88 }).toFile(`${out}/real/${to}.webp`);
console.log(Object.keys(looks.real).length, "rockets, two looks");
