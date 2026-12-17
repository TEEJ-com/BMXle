# BMXel versions

Numbering: small updates go 1.1, 1.2, 1.3 … The number only goes to 2.0 for a
big change, like new graphics. On each update, change the version in three
places: `window.BMXEL_VERSION` and the `verTag` line in `public/index.html`,
and `VERSION` in `public/sw.js`.

## 1.3 (December 2026): replays in full kit
- Replays (top 3, a single run, racing a ghost) now show full riders, pedalling as they did in the run.
- Each posted run saves what the rider wore (jersey, helmet, bike), so replays show their national
  colours, the rainbow jersey, crown helmet and their bike. Runs posted before 1.3 show the national kit.
- The owner's "watch everyone" replay keeps the simple riders, so it can show hundreds at once.
- Clear messages when the anti-spam rule says wait: "Too soon after your last post…" and
  "You changed your rider name a moment ago. Wait 30 seconds…" instead of "Couldn't reach the leaderboard".
- The profile's runs counter no longer skips a run when two saves come close together.

## 1.2 (December 2026): anti-spam
- Each rider's leaderboard entry can change at most once every 30 seconds (a real race is longer),
  so one account can't flood the database. Tested: 2,931 posts in 10 s before, 1 after.
- Taking a rider name is limited the same way, so one account can't grab hundreds of names.
- Only the real leaderboard can be written to, and replays can't be stuffed into the public board.
- The owner can ban a rider: add a document at banned/<rider id> in the Firebase console.
- New test: npm run attack-test.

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
