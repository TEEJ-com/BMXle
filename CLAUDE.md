# Working rules for BMXle

- Version number: keep working on the same version. Only move to a new number when the owner says to publish.
- Never publish or deploy without the owner's go-ahead. New work goes on the tester copy first.
- BETA SX, JAWS and SUMMIT are finished. Don't change them.
- The owner is not a coder: plain words, short answers, and keep token use low.
- Only one chat should change the game at a time. Commit and push finished work so the next chat has it.
- This repo is public. Never commit rider data (attempt files, results downloads, account ids).
- Videos: follow `tools/videos/GUIDE.md`. Player feedback on tracks: `TRACK-NOTES.md`.
- Tester page: `python3 tools/tester/build.py out.html`, then publish it over the existing "BMXle Track Testers" page (claude.ai/artifact/X1TPy7QTLAmQwpdBhS7Ste). Layouts there must match the game.
- Deploying: the owner runs it in Google Cloud Shell. Give one command that downloads the exact commit from GitHub, runs `npm install`, then `npm run deploy`.
- Tracks change at midnight Brisbane (14:00 UTC). The order is `RACES` in `public/index.html`. A live or finished track must never change.
- New tracks: every lander one smooth slope, little pedalling on straights 3 and 4, doable for new riders, with risky lines for fast ones.

## Jump types (TJ's rule, every new or changed track)
The jumps TJ likes, with their exact numbers, are in `JUMPS.md`. Read it before building or changing a track.
- Double: deep, two humps. Has to be jumped.
- Triple: deep, three humps. Has to be jumped.
  The default triple is in `JUMPS.md`. Manual or roll it at race speed and you crash.
  Never use a `gap` part with `mid` for a triple: it squashes the middle hump and TJ hates how it looks. Never put `pump: 1` or the word ROLLERS on it: that is what makes a jump manualable.
- Rollers: low. The only thing that can be manualled.
- Rolling or manualling a double or triple must crash or cost clear time. Check the real ground shape and depth, never the name on the obstacle.
- Tables may be pumped. Every track needs risky lines that are faster, like SLEIGH RIDE's jump out of the straight 1 rollers over the last jump.

## How every track is made: like BETA SX, SUMMIT and SHEPPARTON
TJ rode these three and wants every new or remade track built the same way. Copy their style, not their exact layout.

**Layout**
- Straight 1: two or three proper jumps, with the odd roller. Finish with something big into turn 1.
- Later straights: mix must-jump doubles, step-ups and pro sets with rollers and rhythm sections that give a choice (jump in pairs, manual or pump).
- Tracks should be technical, not simple. The fastest line should include a risky option, like jumping rollers other riders manual.
- Leave room. If a straight feels crammed, make it longer, then check the straights are still at least 11 m apart.

**Jump sizes (never shrink a jump, or its gap, to make it work; find out why it fails and fix that)**
- Straight 1 jumps: about 1.4 to 2.1 m tall and 20 m or longer. Tabletops and doubles: 1.3 m or taller. Rollers: about 0.65 to 0.75 m.
- Gaps on doubles, step-ups and pro sets: 5 to 7 m.
- Take-offs no steeper than about 0.55. Landings no steeper than 0.40 and about 8 to 15 m long.
- Triples and rollers that can be manualled: humps about 6.5 to 8 m apart, so a manual holds its speed at 45 to 58 km/h.

**Smooth ramps**
- Build jumps with the game's own curved jump makers (`double`, `seq`, `pit`, `rollers`), not from measured points joined up, which leaves sharp edges.
- The slope at the bottom of a take-off should not change by more than about 0.3 over 1 m.

**When a jump fails, it is usually because** the landing is too short, the bottom of the take-off is too sharp and kills the speed, or the next jump is too close. A rhythm section right before a big jump also slows riders too much; put it first on the straight.

**Checks before TJ rides it**
- Test full laps, corners included. Compare clean laps with BETA SX and SUMMIT, so it is not too easy.
- Rolling or manualling a double, step-up or pro set must crash or be clearly slower. Holding manual down a whole straight must not work.
- Run 5 million tries. The fastest line should jump every big jump. Film it with the buttons on screen.

## Test first, then TJ rides
TJ, 24 Dec: "Do the tests before you make me play". Never ask TJ to ride or approve a track until its full 5 million tries are finished, the fastest laps have been checked jump by jump (every must-jump is jumped, nothing pumped or skipped) and any problem is fixed and tested again. Then send the link, the fastest-line video and the result together.

## Difficulty label
Every track shows Easy, Medium or Hard on the menu (`LEVELS` in `public/index.html`). TJ set SHEPPARTON to Hard and SLEIGH RIDE to Medium; rate others against those. Add a level for every new track.

## Race order (TJ's rule, 24 Dec 2026)
- Cycle: 2 cool-shaped tracks, then 1 normal one (up-and-back, or a real-life track like SHEPPARTON).
- Only tracks that have finished their 5 million tries on their current layout go in the schedule.
- Show TJ the order and the tester first. Nothing goes in the game until TJ says yes.

## The app (iPhone and Android)
- It lives in `app/` and is built from the website's game. Read `app/README.md` before changing it.
- The app has the moving rider and Apple sign-in; the website stays as it is unless TJ says otherwise.
- Every time the website is updated, also run `cd app && node build.mjs --update` and commit `public/app/`, or the app won't get the new tracks.
- Once a month TJ runs `python3 tools/clear_deleted.py` in Cloud Shell to clear deleted riders' attempts.
