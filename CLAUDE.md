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
  The default triple, use this exact shape: `SEQ("... TRIPLE", [["lip", 1.2, 0.52], ["down", 2.4, 0.2], ["up", 1.2, 2.4], ["down", 2.4, 0.2], ["up", 1.2, 2.4], ["down", 8.5, 0, { at: 0.68, sl: 0.28 }]])`. Three full, even humps, then a rounded lander like the back of a roller: no flat pad on top, no long fat slope. Manual or roll it at race speed and you crash.
  Never use a `gap` part with `mid` for a triple: it squashes the middle hump and TJ hates how it looks. Never put `pump: 1` or the word ROLLERS on it: that is what makes a jump manualable.
- Rollers: low. The only thing that can be manualled.
- Rolling or manualling a double or triple must crash or cost clear time. Check the real ground shape and depth, never the name on the obstacle.
- Tables may be pumped. Every track needs risky lines that are faster, like SLEIGH RIDE's jump out of the straight 1 rollers over the last jump.
