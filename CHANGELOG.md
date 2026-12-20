# BMXel versions

Numbering: small updates go 1.1, 1.2, 1.3 … The number only goes to 2.0 for a
big change, like new graphics. On each update, change the version in three
places: `window.BMXEL_VERSION` and the `verTag` line in `public/index.html`,
and `VERSION` in `public/sw.js`.

## 1.25
- Replay cameras: the CAM button now cycles CHASE, HIGH, FRONT (facing the rider), SIDE (alongside), TV (fixed trackside cameras the rider passes), DRONE (high over the whole pack) and TOUR (moves round every rider in turn, mixing the angles).
- HIDE clears the replay buttons and standings off the screen for screen recording; tap anywhere to bring them back.

## 1.24
- Race History (owner only): a RACE HISTORY button on the leaderboard lists every race. Tapping a past one reopens it with its final leaderboard, replays and WATCH EVERYONE. Past races are read-only: no times are posted and no attempts counted. Tap the track name on the menu to go back to today's race.
- Races are now listed in RACES (track + closing time). Each keeps its own leaderboard forever. Add the next race to the end of the list.

## 1.23
- Fixed: phones that had played before could keep running an older copy of the game for up to an hour after an update ("leaderboard isn't available"). The site now tells browsers to check for a newer copy every time.

## 1.22
- Fixed: watching replays and racing a replay didn't work on the website. The public replay copy for the top 10 was only saved if the phone already knew its place, which it often didn't yet. The place is now counted on the server when the time is saved.
- Any top-10 rider whose replay copy is missing gets it put back automatically the next time they open the game.

## 1.21
- Leaderboard shows new times without refreshing: queries no longer filter by track (each track period has its own board), so they need no special database index; a dropped live board reconnects by itself after 5 s; and the board re-subscribes right after a time is saved.

## 1.20
- Fix: the website couldn't read the per-track leaderboards (read rule missed the date suffix), so posts looked like they failed with "Too soon".
- Saving a time is fully automatic: no POST/RETRY button. Failed saves retry by themselves (5 s, 15 s, 45 s, 2 min, 5 min) and the run is kept on the phone and posted next time the game opens. The name box only appears when the rider has no name or the name is taken.

## 1.19
- Claiming a time right after signing in no longer says "You changed your rider name a moment ago". The same run can't be posted twice at once, only one name claim runs at a time, and if the 30-second name rule still refuses, the game waits and retries by itself.

## 1.18
- Daily attempts counter next to the track name ("1,234 ATTEMPTS TODAY"): every gate drop by anyone, guests included, counted per Brisbane day in attempts/YYYYMMDD. Read at most every 30 s on the menu.
- Fix: claiming a time failed on the website since 1.15 (per-period leaderboards were missing the anti-spam timestamp).

## 1.17
- Anonymous usage stats on the website (Google Analytics via Firebase): visits, time played, every button tap (with the screen it was on), race starts and finishes, crashes (cause and distance), and Google sign-ins from CLAIM YOUR TIME. Ad features off. Privacy page updated.

## 1.16
- Winner gear locked for everyone (GEAR_OPEN = false): rainbow jersey, trike and crown helmet need daily wins.
- New achievements tied to them: DAILY WINNER (1 win, rainbow jersey), HAT TRICK (3 wins, trike), CROWNED (5 wins, crown). Replaces the old locked "Win a day".

## 1.15
- Leaderboard starts empty: the 5 house riders are hidden (SHOW_HOUSE_RIDERS = false), so only real players' times show.
- One-time wipe of each device's saved best times and splits (name, kit, streak and achievements kept).
- Every track period has its own leaderboard and device best (keyed by the end date), so times wipe each time the track resets.

## 1.14 (December 2026): BETA SX weekend clock
- BETA SX runs all weekend: the menu clock counts down to midnight at the end of Sunday 20 December, Brisbane time
  (e.g. "2D 11H 34M", then hours, minutes and seconds on the last day). Afterwards it reads NEW TRACK SOON.

## 1.13 (December 2026): BETA SX, ride straight away
- The track is now called BETA SX (same Brisbane SX layout, same leaderboard).
- The RIDE button is now RACE, and it starts a run straight away: no name or country needed. A name is only asked for when posting a time.
- Where Google sign-in isn't available (the Claude page), the CLAIM and SIGN IN buttons are hidden.

## 1.12 (December 2026): back to Brisbane SX only
- Everyone rides Brisbane SX again; the track picker is hidden.
- The four test tracks are still in the code: set SHOW_TEST_TRACKS to true to bring the picker back.
- Riders who had picked another test track are moved back to Brisbane SX.

## 1.11 (December 2026): achievements work on any track
- No achievement depends on a particular test track any more, so they keep working when the daily track arrives.
- TRIPLE THREAT: clear any pit triple, on any track, without going down on it (crashing elsewhere is fine).
- TRACK TOURIST: finish 5 different tracks (each daily track will count as a new one).
- Tracks are remembered by their track id; older saves are converted, so nothing is counted twice.

## 1.10 (December 2026): achievements and the streak popup
- 18 achievements (plus 2 that unlock with the daily track): first finish, crashes, clean runs, PBs, perfect snaps,
  manual combos, top speed, Pit Row triple, every track, leaderboard places and streaks.
- Earned achievements drop down from the top of the screen, but never mid-race: they wait until you finish.
- Trophy button on the menu opens the achievements page with progress (e.g. 4/10 crashes).
- Achievements save on the device and follow signed-in riders to their account.
- Streak popup with a flame and this week's days: on opening the game, when your first finish of the day grows
  the streak, and once when a streak of 2+ days ends. The menu ribbon now shows the flame too.

## 1.9 (December 2026): new menu, The Shed, info pages, account streak
- New menu: a compact card at the bottom with the track showing above it, and round buttons along the top
  (full screen, controls/how to play, sound, rider account). Today's date next to the track clock.
- THE SHED: pick your jersey, helmet and bike. The rider account now only holds your name and country.
- CHANGE TRACK opens the test-track picker on its own screen.
- Working About, Fair Play, Privacy and Terms pages (contact: hello@bmxle.com).
- The daily streak follows signed-in riders to every device; the longer streak wins when a phone and an account meet.

## 1.8 (December 2026): daily streak, How To Play tab
- Daily streak ribbon in the menu's top corner: days in a row you've finished a run (resets at midnight Brisbane time).
  A "N DAY STREAK" pop-up shows on your first finish each day.
- The how-to-play list moved off the menu into its own HOW TO PLAY page.

## 1.7 (December 2026): renamed to BMXle
- The game is now called BMXle (like Wordle): page title, menu logo, home-screen name and version tag.
- Saved data keeps its old internal keys, so riders keep their names, bests and track choice.

## 1.6 (December 2026): Pit Row triple moved up to turn 1
- The triple now sits right at the end of straight 1, landing just before turn 1.
- Three rollers fill the run-up between the first pit and the triple.

## 1.5 (December 2026): Pit Row triple
- Pit Row's last jump into turn 1 is now a TRIPLE: three jumps in a row over a deep pit.
  It has to be jumped: rolling it, or landing on the middle jump, puts you down.
- To give riders enough speed for it, the deep double before it on straight 1 is gone.

## 1.4 (December 2026): test tracks, manual doubles, podium billboard
- Four new test tracks, all pro straights (one line), each with its own leaderboard:
  Rhythm Valley (rhythm), Big Sky SX (big air), Club Loop (local club, 5 m hill), Pit Row (pits and deep doubles).
  Pick one under TEST TRACKS on the menu. The live game is planned to run one daily track instead.
- New obstacle, the MANUAL DOUBLE: rounded humps you can pop like a double, but manualling over them is faster
  (0.3 to 0.6 s quicker than jumping it in testing).
- A billboard behind turn 1 on every track shows the top 3 on a podium, in their kits, with their times.
  It updates when the top 3 changes. Leaderboard entries now save the rider's kit.
- Physics fix: manualling over a lone roller gave one kick for every roller on the track (straight to top speed).
  Now it's one kick per roller. Brisbane is about 0.2 s slower for a good rider; no new crashes.
- New test: npm run track-test rides every track with an autopilot using the game's real physics.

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

## 1.26
- Every attempt is saved (each gate drop: finished, crashed or quit, guests included) to a private list only the owner can read.
- Owner-only DOWNLOAD EVERY ATTEMPT button on the leaderboard: one file with every attempt's replay, time and when it was ridden.

## 1.27
- Race winners: when a race ends its leaderboard locks (the database refuses late times), and whoever is 1st on it wins.
- The winner's game finds the win the next time they open it, shows a "YOU WON" pop-up and unlocks DAILY WINNER and the rainbow jersey (3 and 5 wins unlock the trike and crown helmet).
- After a race ends, the menu clock shows "WON BY <name>" and finish screens say times are no longer posted.

## 1.34
- DOWNLOAD EVERY ATTEMPT has no limit any more (it stopped at 60,000) and saves in files of 25,000 attempts each: part1, part2, ... Each file says which attempts it holds (from/to times).

## 1.33
- The next track, Big Sky SX, is now called JAWS.
- Top-8 plates: riders who placed 1st-8th in the race that just ended show their place in brackets next to their name, e.g. TJ (4), on the next race only (leaderboard, billboard, replays).
- When a race closes: the winner gets a RAINBOW JERSEY UNLOCKED pop-up; everyone else who posted a time gets a pop-up with their final place out of how many riders. Shown once per account (on any device), the first time they open the game after the race ends and the next track starts.
- Nothing changes on BETA SX while it is live.

## 1.32
- Big Sky SX is the next race: it starts when BETA SX closes (midnight Sunday 20 Dec, Brisbane) and runs 24 hours.
- Big Sky SX is indoors (concrete floor, roof lights, bleachers with fans in the riders' country colours) and has the new step-up / tabletop / step-down on straight 2.
- New manual physics (manual drives you down backsides, sticks to rollers, does nothing on pits and deep jumps) only apply on Big Sky; BETA SX rides exactly as before.
- When a race closes with the game open, the winner shows briefly and then the new track loads by itself.

## 1.31
- RIDER SINCE on the account page now shows the day the Google account first signed in (from Firebase sign-in), in Brisbane time. Before, a profile save that ran before the profile finished loading could reset it to a later day.
- New profiles take their start date from the account too.

## 1.30
- Replay SIDE camera recalibrated: it now sits right beside the rider and keeps the whole bike in frame.
- Owner-only DOWNLOAD RESULTS & STREAKS: every race's winner and top 5, plus each rider's win streak and top-5 streak (races in a row; placing outside or not racing ends it).

## 1.29
- Streak row starts on the day your current streak run began, shown with weekday initials, and day 7 is the chest.

## 1.28
- Streak pop-up shows days 1–7 with a chest on day 7, and a "days to a chest" line. Streaks still only grow when you finish a full run.
- Sign-in inside Instagram, Facebook, TikTok or Snapchat's own browser now explains how to open the game in a real browser, since Google refuses sign-in there.
- If the Google sign-in popup hangs for 12 seconds, the button comes back and a second tap signs in on a full page instead.
- Saving a rider name no longer freezes on "Saving…": the rider goes straight back to the game and a message says when the name is saved (or if it's taken).
- A second name change now waits 10 seconds instead of 30.
- App Check (Google reCAPTCHA v3) is ready: once its site key is added to firebase-config.js and Firestore enforcement is turned on, only the real game can save. The Privacy page mentions it.
- tools/billing-cap: a one-time Cloud Shell setup that turns billing off by itself if a month's cost passes the budget.
