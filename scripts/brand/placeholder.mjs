// Draws the picture shown for reports that have none, from the logo SVGs in assets/brand.
//   node scripts/brand/placeholder.mjs        (needs Playwright with Chromium)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");
const assets = join(dirname(fileURLToPath(import.meta.url)), "../../assets");

/** The logo in white, scaled to a height and centred on (cx, cy). */
function logo(name, cx, cy, height) {
  const svg = readFileSync(join(assets, "brand", name), "utf8");
  const [x, y, w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
  const k = height / h;
  const inner = svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, "").replaceAll('fill="#05346C"', 'fill="#fff"');
  return `<g transform="translate(${cx - (w * k) / 2 - x * k} ${cy - (height / 2) - y * k}) scale(${k})">${inner}</g>`;
}

// Streets, drawn on a 1280 x 720 field. Main roads are wider and lighter.
const SIDE = [
  "M-20 96H1300", "M-20 236H470L560 300H1300", "M-20 470H1300", "M-20 628H820L940 560H1300",
  "M92 -20V740", "M250 -20V236L330 330V740", "M905 -20V300L860 400V740", "M1052 -20V740", "M1196 -20V470L1130 560V740",
  "M92 350H330", "M905 180H1196", "M1052 390H1300", "M-20 550H250", "M420 96V236", "M700 -20V96", "M640 628V740", "M470 470V628",
];
const MAIN = ["M-20 150C200 150 190 690 560 690S1060 250 1300 330", "M760 -20C700 200 980 420 1010 740"];

const art = (w, h, mark) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#095497"/><stop offset="1" stop-color="#05346C"/></linearGradient>
    <radialGradient id="calm"><stop offset=".6" stop-color="#074383"/><stop offset="1" stop-color="#074383" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <g transform="translate(${w / 2} ${h / 2}) scale(${Math.max(w / 1280, h / 720)}) translate(-640 -360)" fill="none" stroke-linejoin="round">
    <g stroke="#0A8DBB" stroke-opacity=".38" stroke-width="7">${SIDE.map((d) => `<path d="${d}"/>`).join("")}</g>
    <g stroke="#0A8DBB" stroke-opacity=".8" stroke-width="18">${MAIN.map((d) => `<path d="${d}"/>`).join("")}</g>
    <ellipse cx="640" cy="360" rx="430" ry="390" fill="url(#calm)"/>
  </g>
  ${mark}
</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, w, h, mark] of [
  ["report-placeholder.jpg", 1280, 720, logo("logo-lockup.svg", 640, 360, 470)],
  ["report-placeholder-small.jpg", 416, 312, logo("logo-crest.svg", 208, 156, 216)],
]) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${art(w, h, mark)}`);
  await page.screenshot({ path: join(assets, "images", file), type: "jpeg", quality: 90 });
}
await browser.close();
