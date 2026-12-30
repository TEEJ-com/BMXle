# BMXle app (iPhone and Android)

The app is the same game as bmxle.com with the same accounts, daily track and leaderboard. `build.mjs` copies `../public` and swaps in the phone parts, so the website is never changed from here. The build stops if the riding (the CORE part of the game) would be any different.

- `npm run mac` on a Mac: sets up Firebase, builds, opens Xcode.
- `npm test`: signs in, races, posts, checks the leaderboard and deletes the account, on a local copy. Start `npm run emulators` in the main folder first, and run `npm run build` here.
- `src/native.js` sign-in sheet, vibration, downloading new tracks. `src/account.js` + `src/delete.js` accounts. `src/names.js` rude names. `motion/` how the rider's body moves (looks only).
- `store/` icon, screenshots and the words for the App Store.

## New tracks without a new App Store version
After any change to `public/index.html`, run `node build.mjs --update` here and commit `public/app/`. It goes live with the website's normal deploy, and apps pick it up by themselves. A new App Store version is only needed when the iPhone or Android side changes; then raise `SHELL` in `src/native.js` and `shell` in `build.mjs` together.

## New versions in the App Store
The build number goes up by itself (the date and hour). The version people see (`MARKETING_VERSION`, now 1.0) must stay lower than the game's own version (1.56 and up), or phones refuse new tracks.

## Never commit
`GoogleService-Info.plist`, `google-services.json`, signing keys.
