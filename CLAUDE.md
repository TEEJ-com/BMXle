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

## Jump sizes: BETA SX is the template
TJ's rule: build jumps to BETA SX's sizes, and never shrink a jump to make it work. If riders can't clear it, find out why and fix that.
- First straight: jumps about 1.4 to 2.1 m tall and 20 m or longer. Rollers 0.7 m. Tabletops and doubles 1.3 m or more.
- Slopes: take-offs no steeper than about 0.55, landings no steeper than 0.40, landings about 7 to 15 m long.
- Usual reasons a jump fails: the landing is too short, the bottom of the take-off is too sharp and kills the speed, or the next jump is too close to land before it. If the straight is too short, make it longer.
- Test a jump on full laps, corner included, not on its own.
- Triples and rhythm sections that can be manualled need humps about 6.5 to 8 m apart, so a manual keeps its speed at 45 to 58 km/h.
- Tracks should be technical like BETA SX and SUMMIT, not simple.
- Build jumps with the game's own curved jump makers (`double`, `seq`, `pit`, `rollers`), not from measured points joined up. Straight-edged ramps feel sharp. The slope at the bottom of a take-off should not change by more than about 0.3 over 1 m.
- Gaps: 5 to 7 m, like BETA SX. A tuner must not cut the gap or the height to make a jump easier.
- If a straight feels crammed, make it longer. Then check the straights are still at least 11 m apart.
