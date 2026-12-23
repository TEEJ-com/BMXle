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
