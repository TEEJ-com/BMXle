// Draws the Android icons and opening-screen word from store/icon.html: node resources/android-art.mjs
// Android crops the icon to a circle or other shape, so the word and bike are shrunk into the middle and the scenery runs past the edges.
import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright"), at = f => fileURLToPath(new URL(f, import.meta.url));
const RES = "../android/app/src/main/res/", DPI = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const b = await chromium.launch(), p = await b.newPage();
await p.goto("file://" + at("../store/icon.html")); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
await p.evaluate(() => {
  const svg = document.querySelector("svg"), defs = svg.querySelector("defs").outerHTML, kids = [...svg.children].filter(e => e.tagName !== "defs").map(e => e.outerHTML);
  const [, sun, , , , bike, ...word] = kids, put = "translate(512 512) scale(.7) translate(-515 -356)";
  const wrap = (s, view = "0 0 1024 1024") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" style="width:100vw;height:100vh">${defs}${s}</svg>`;
  const back = `<rect width="1024" height="1024" fill="url(#s)"/><g transform="${put}">${sun}
    <path d="M-300 740 Q-150 780 0 700 Q180 610 330 690 T700 650 T1024 690 Q1180 760 1330 700 V1200 H-300Z" fill="#1c4a55" opacity=".55"/>
    <path d="M-300 965 L0 960 C190 950 330 900 470 742 L520 742 C560 870 700 930 1024 900 L1330 880 V1200 H-300Z" fill="url(#d)"/>
    <path d="M-300 965 L0 960 C190 950 330 900 470 742 L520 742" fill="none" stroke="#fdf3e1" stroke-width="14" stroke-linecap="round"/></g>`;
  const front = `<g transform="${put}">${bike}${word.join("")}</g>`, crop = "170.67 170.67 682.66 682.66"; // the middle 72 of 108
  window.ART = {
    front: wrap(front), back: wrap(back), square: `<div style="width:100vw;height:100vh;overflow:hidden;border-radius:18%">${svg.outerHTML.replace(/width="1024" height="1024"/, 'style="width:100vw;height:100vh"')}</div>`,
    round: `<div style="width:100vw;height:100vh;overflow:hidden;border-radius:50%">${wrap(back + front, crop)}</div>`,
    word: wrap(`<g font-family="Anton" font-size="236" text-anchor="middle"><text x="521" y="615" fill="#e8603c">BMXLE</text><text x="512" y="604" fill="#fdf3e1">BMXLE</text></g>`),
  };
});
const draw = async (art, size, file) => {
  await p.setViewportSize({ width: size, height: size }); await p.evaluate(a => { document.body.innerHTML = window.ART[a]; }, art);
  fs.mkdirSync(at(file.replace(/[^/]+$/, "")), { recursive: true }); await p.screenshot({ path: at(file), omitBackground: true });
};
for (const [d, k] of Object.entries(DPI)) {
  const m = `${RES}mipmap-${d}/ic_launcher`;
  await draw("front", 108 * k, m + "_foreground.png"); await draw("back", 108 * k, m + "_background.png");
  await draw("square", 48 * k, m + ".png"); await draw("round", 48 * k, m + "_round.png");
  await draw("word", 288 * k, `${RES}drawable-${d}/splash_word.png`);
}
await b.close();
