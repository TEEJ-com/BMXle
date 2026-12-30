// Draws the app icon and the opening screen: node store/art.mjs
import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright"), at = f => fileURLToPath(new URL(f, import.meta.url));
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
await p.goto("file://" + at("icon.html")); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
await p.screenshot({ path: at("../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png") });
const q = await b.newPage({ viewport: { width: 2732, height: 2732 } }); await q.goto("file://" + at("icon.html"));
await q.evaluate(() => { document.body.innerHTML = '<div style="width:2732px;height:2732px;background:#102026;display:flex;align-items:center;justify-content:center;font:300px/1 Anton;color:#fdf3e1;text-shadow:12px 14px 0 #e8603c">BMXLE</div>'; }); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(200);
for (const n of ["", "-1", "-2"]) await q.screenshot({ path: at(`../ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${n}.png`) });
await b.close();
