# BMXel

A 3D BMX racing game for your phone's web browser, with a live online leaderboard.
Hosting and the leaderboard run on Firebase (Google).

## What's where
- `public/`: the website itself
  - `index.html`: the whole game
  - `firebase-config.js`: your Firebase project's web settings (fill these in once)
  - `vendor/three.min.js`: the 3D engine (three.js r128, MIT licence)
  - `vendor/firebase-bridge.js`: built from `src/bridge.js` by `npm run build`; connects the leaderboard to Firebase
  - `manifest.webmanifest`, `icons/`: let players add it to their home screen like an app
  - `sw.js`: lets the game load offline. Change `VERSION` in it every time you publish an update.
- `firestore.rules`: who can read and write the leaderboard (blocks fake times and posting as someone else)
- `firestore.indexes.json`: database indexes the leaderboard needs
- `firebase.json`: hosting and database settings

## How the leaderboard works
- Guests play straight away with any name. Their best time is saved on their phone only.
- When they finish, CLAIM YOUR TIME signs them in with Google and posts the run to the leaderboard.
- Signed-in riders' names are first come, first served (locked to their Google account).
- In the Firebase console, turn on Authentication > Sign-in method > Google.
- `best-pro`: each rider's best time (everyone can see it, updates live).
- `top-pro`: replays of the top 10 (everyone can watch).
- `runs-pro`: each rider's full best run with replay (only that rider and the owner can read it).

## Making yourself the owner
The owner can watch everyone's replays and download all runs.
1. Open the game, then open the browser console and type `bmxelRiderId()` to see your rider id.
2. In the Firebase console, go to Firestore Database and create a collection `admins` with a document whose ID is your rider id (any field, e.g. `owner: true`).

## Commands
- `npm install`: install the tools (once)
- `npm run build`: rebuild the Firebase connector after editing `src/bridge.js`
- `npx firebase login`: sign in to your Google account (once)
- `npx firebase use --add`: pick your Firebase project (once)
- `npm run deploy`: publish the website, database rules and indexes
- `npm run emulators`: run a local test copy of Firebase (needs Java 25+)
- `npm run load-test`: with the emulators running, 100 signed-in riders post 10 runs each at the same moment
