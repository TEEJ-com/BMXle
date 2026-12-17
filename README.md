# BMXel

A 3D BMX racing game for your phone's web browser.

## Files
- `index.html`: the whole game
- `vendor/three.min.js`: the 3D engine (three.js r128, MIT licence)
- `manifest.webmanifest`, `icons/`: lets players add it to their home screen like an app
- `sw.js`: makes the game work offline after the first visit. Change `VERSION` in it each time you publish an update.

## Publishing
The site is served by GitHub Pages from the `main` branch. To update the game, replace `index.html` and push.
