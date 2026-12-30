// Run on the Mac: npm run mac
// Checks everything is there, builds the game into the iPhone project and opens Xcode.
import { existsSync, statSync, readFileSync, writeFileSync, copyFileSync, readdirSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join, dirname } from "node:path"; import { fileURLToPath } from "node:url";
process.chdir(dirname(fileURLToPath(import.meta.url)));
const stop = m => { console.log("\n❌ " + m + "\n"); process.exit(1); }, ok = m => console.log("✅ " + m);
const G = "GoogleService-Info.plist", ID = "com.bmxle.app";
if (process.platform !== "darwin" && !process.env.TEST) stop("This part only works on a Mac.");
if (+process.versions.node.split(".")[0] < 24) stop("Node is too old. Get the LTS version from nodejs.org, then run this again.");
if (!process.env.TEST) { const x = spawnSync("xcodebuild", ["-version"], { encoding: "utf8" }); if (x.status !== 0) stop("Xcode isn't ready. Install Xcode from the Mac App Store, open it once and accept the terms, then run this again."); ok(x.stdout.split("\n")[0]); }
const key = (t, k) => (new RegExp(`<key>${k}</key>\\s*<string>([^<]*)</string>`).exec(t) || [])[1];
{ // the newest file from Firebase in Downloads wins, so a fixed one replaces a wrong one
  const d = join(process.env.TEST_HOME || homedir(), "Downloads"), f = existsSync(d) ? readdirSync(d).filter(n => /^GoogleService-Info.*\.plist$/.test(n)).filter(n => key(readFileSync(join(d, n), "utf8"), "BUNDLE_ID") === ID).sort((a, b) => statSync(join(d, b)).mtimeMs - statSync(join(d, a)).mtimeMs)[0] : null;
  if (!f && !existsSync(G)) stop(`Can't find ${G} for ${ID} in your Downloads folder.\n   Get it from Firebase: Project settings > Your apps > Add app > iPhone, bundle ID ${ID}.`);
  if (f) copyFileSync(join(d, f), G);
}
const g = readFileSync(G, "utf8"), scheme = key(g, "REVERSED_CLIENT_ID");
if (key(g, "BUNDLE_ID") !== ID) stop(`${G} is for a different app (${key(g, "BUNDLE_ID")}). It needs to be ${ID}.`);
if (key(g, "PROJECT_ID") !== "bmxel-f6895") stop(`${G} is from a different Firebase project (${key(g, "PROJECT_ID")}), so the leaderboard wouldn't match. It needs to be bmxel-f6895.`);
if (!scheme) stop(`${G} has no Google sign-in in it. In Firebase, check Authentication > Sign-in method > Google is on, then download the file again.`);
copyFileSync(G, "ios/App/App/" + G);
const P = "ios/App/App/Info.plist", t = readFileSync(P, "utf8"), n = t.replace(/(<string>google<\/string>\s*<key>CFBundleURLSchemes<\/key>\s*<array>\s*<string>)[^<]*/, (m, a) => a + scheme);
if (!n.includes(scheme)) stop("Couldn't set up Google sign-in in Info.plist."); writeFileSync(P, n); ok("Firebase and Google sign-in set up");
// Apple needs a higher build number every upload, so it's the date and hour
const X = "ios/App/App.xcodeproj/project.pbxproj", num = new Date().toISOString().slice(0, 13).replace(/\D/g, ""); writeFileSync(X, readFileSync(X, "utf8").replace(/CURRENT_PROJECT_VERSION = \d+;/g, `CURRENT_PROJECT_VERSION = ${num};`)); ok("Build number " + num);
const run = (...a) => execFileSync(process.execPath, a, { stdio: "inherit" });
run("build.mjs"); run("node_modules/@capacitor/cli/bin/capacitor", "sync", "ios"); ok("Game copied into the iPhone app");
if (!process.env.TEST) { execFileSync("open", ["ios/App/App.xcodeproj"]); ok("Opening Xcode"); }
