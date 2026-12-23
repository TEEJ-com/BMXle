# Making BMXle videos

Read this first, then reuse these files. Don't rebuild them. Keep token use low: no image checks beyond one or two contact sheets per video.

## Steps
```bash
source tools/videos/setup.sh ~/vid            # once per session: voice, fonts and a recording copy of the game. Sets $VW
python3 tools/videos/live.py ridge 20261223   # board + top 10 replays. Track keys and dates are in RACES in public/index.html
python3 tools/videos/prep.py 2026-12-23T14:00:00 part1.json part2.json   # finished race only: the "every attempt" files from the owner. Prints every stat needed
(cd $VW/tts && ./venv/bin/python vo.py lines.json am_fenrir | tail -1 > ../vdur1.json)   # {"key":"spoken line"} -> vo_key.wav + lengths
(cd $VW/site && python3 -m http.server 8796 &)
V=champ RACE=20261223 PLAN=1 node tools/videos/rec-daily.js        # timing plan and gaps over 2 s
V=champ RACE=20261223 ONLY=20,300,700 node tools/videos/rec-daily.js   # test frames in $VW/v_champ
V=champ RACE=20261223 A=0 Z=400 node tools/videos/rec-daily.js     # render a part. Run 4 parts at once
python3 tools/videos/mk.py champ /path/out.mp4                    # adds the voice, writes the mp4 and a contact sheet
```
Every `vdur*.json` in $VW is read. Delete the test frames before a full render.

## Templates
- `rec-daily.js` (finished race): swarm, champ, slow, most, ctry, avg, crash, lead, top8, jack (a guest beat the winner). About 35-45 s each.
- `rec-live.js` (race still open): story (top 3, camera cuts, top 10 on screen), five, names (everyone on the board), hundred (top 100, after prep.py), mine (one rider's runs; fill `mine` in ridge.json).
- Names fill themselves in: RIDER1-10 = final places, SLOWRIDER, GUESTRIDER (fastest guest), MOSTRIDER. **Everything else is from SUMMIT / RIDGELINE and must be rewritten for the new race**: times, counts, places, countries, distances, race length (31.8 s), cut times, and the lines. `example-lines.json` has the old wording by key.
- Check who leads and when from the replays before writing a line about it.
- Cameras: 0 chase, 1 high, 2 front, 4 trackside, 5 drone. Never 3 (side).

## How the owner likes them
- 1080x1920, 30 fps, voice am_fenrir. Say "J Bob", "T J", "B M X L E dot com".
- A clear title on the first frame saying which video it is. Graphics near the middle, not at the very top or bottom (Instagram covers those).
- No silence over about 2 seconds. Smooth camera that follows the winner.
- Lists start blurred and unblur one at a time. Showcase players.
- Swarm: every single run, not a sample. Slowest: show their name and country, with the top 10 riding too. Most attempts: name, bike and gear, different camera angles.
- Only use counts from before midnight Brisbane (14:00 UTC). Riders with the same time share a place.
- The winner / rainbow jersey video does best. Posts about an open race go out of date: recheck the board just before sending.
- Don't pick he or she for a rider. Use the name.
- The repo is public: never commit attempt files, results, rider lists or videos.
