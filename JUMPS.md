# Jumps TJ likes

Use these shapes when you build or change a track. Copy the numbers as they are. Only add a jump here when TJ says they like it.
`START` is how many metres into the straight the jump begins. The rules for doubles, triples and rollers are in `CLAUDE.md`.

## Triple (the default)
Three full, even humps. The last hump drops straight off the top like the other two, then runs down one long slope. Manual or roll it at race speed and you crash.
Best straight out of a turn (START 6.5). From SLEIGH RIDE, straight 3.
```js
["seq", START, SEQ("TRIPLE", [["lip", 1.2, 0.52], ["down", 2.4, 0.2], ["up", 1.2, 2.4], ["down", 2.4, 0.2], ["up", 1.2, 2.4], ["down", 10, 0, { at: 0.54, sl: 0.18 }]])]
```
The `{ at, sl }` part makes the long slope. The live game does not have it until SLEIGH RIDE's new triple is published.

## Risky fast line: jump out of the rollers over the next jump
Two rollers, then a table. A good rider jumps out of the rollers and clears the whole table, about 17m, and it is around half a second faster than manualling. From SLEIGH RIDE, straight 1.
```js
["rollers", 59, { n: 2, len: 7, h: 0.7 }],
["seq", 78, SEQ("PRESENT STACK", [["lip", 1.5, 0.52], ["top", 5], ["down", 14, 0]])]
```

## Tall step-up, first jump of the track
From EMBER, straight 1. TJ likes it as a speed check: "that's cool, something different" (24 Dec). Keep it, and a speed check like this is fine as a first jump now and then on other tracks.
```js
["seq", 24, { label: "TALL STEP-UP", parts: [["lip", 1.4, 0.6], ["gap", 5, 0.3, 2.8], ["top", 0.4], ["down", 15, 0]] }]
```

## Tall step-up table, first jump of the track
From NEON, straight 1.
```js
["seq", 24, { label: "TALL STEP-UP TABLE", parts: [["lip", 1.6, 0.62], ["gap", 4.5, 0.3, 3], ["top", 8], ["down", 16.8, 0]] }]
```

# Jumps TJ does not like
- A triple with a squashed middle hump (a `gap` part with `mid`).
- A last hump that stays flat on top, so it looks like a tabletop. Draw the jump side-on before showing it.
- A lander that steps down partway (JAWS's step-up table).
- A deep double or triple that can be manualled, or a first straight you can pump all the way down.
- A table or hump in the middle of a gap: gap, short top, gap, lander (two `gap` parts with only a `top` between them). Awkward to ride and not smooth, and on COASTLINE's last straight it is quicker to pump it than jump it. Never use it. Same shape: ROLLER STEP-DOWN (BETA SX, COASTLINE), CAMELBACK (RIDGELINE), STEP-UP TABLE (JAWS). Those tracks are finished, so leave them, but don't copy it.

# Names
- Name a jump by how it looks from the side. A long lip into a big flat-topped lander is a ROLLER TABLETOP. A double with a roller on the end of its landing is a DOUBLE INTO ROLLER.
- Words like ROLLER or RHYTHM in a name change how the jump rides. In the unpublished tracks, `ride: "DOUBLE"` keeps it riding as a double whatever it is called.

## How doubles should feel (TJ, 24 Dec, after riding the rebuilt SHIPWRECK)
- SHIPWRECK is approved as ridden. Don't change it without asking.
- SHEPPARTON is approved as ridden (smooth ramps, long third straight). Don't change it without asking.
- Good: some doubles can be manualled, but you land hard and lose time, so jumping is faster.
- Rollers and low rhythm jumps: manual or pump is quicker, like real life.
- Pro set and berm jump: crash if you come up short. Pro jumps, step-ups, step-downs and the triple: slower or a crash if you stay on the ground.
- No tabletop on the first straight that is quicker to pump than to jump.
