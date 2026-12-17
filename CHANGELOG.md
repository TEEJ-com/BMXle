# BMXel versions

Numbering: small updates go 1.1, 1.2, 1.3 … The number only goes to 2.0 for a
big change, like new graphics. On each update, change the version in three
places: `window.BMXEL_VERSION` and the `verTag` line in `public/index.html`,
and `VERSION` in `public/sw.js`.

## 1.1 (December 2026): the web version
- Runs on its own website on Firebase (bmxel-f6895), with no Claude account needed.
- Guests play with any name; CLAIM YOUR TIME signs in with Google and posts the run.
- Live leaderboard shows the top 10; each player sees their own place.
- Rider names are locked to their Google account.
- PC keyboard layout (arrows, SPACE, SHIFT, B, R, C, ESC).
- Installable on phones (home-screen icon, full screen, works offline after the first visit).
- Leaderboard only updates live on the menu and finish screens, to save reads.

## 1.0: the original
- The Claude artifact version (BMXel on claude.ai), saved as `BMXel v1.0 (original).html`.
