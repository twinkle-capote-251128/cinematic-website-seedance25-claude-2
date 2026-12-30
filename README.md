# Vesper Kane: Sodium Hours

A single-page site for a fictional music artist, built like the opening titles of a concert film: hero, interlude, discography, tour, close. Vite, vanilla JS, GSAP, Three.js and Lenis.

```
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## Footage

**The clips in `public/clips` are stand-ins.** They are rendered from shaders by `tools/render.mjs`, not generated with Seedance. The prompts for the real footage are in `tools/shots.json`.

`tools/footage.mjs` runs those prompts on Seedance 2.5 through the Higgsfield CLI and needs about 1,360 credits (256 for the two artist takes, 1,104 for the rest). It only prints the plan unless given `--go`. The paid path has not been run yet.

```
node tools/footage.mjs artist --go                 # two takes of the artist
node tools/footage.mjs install artist-a            # install the better one
node tools/footage.mjs rest --ref <job id> --go    # everything else, graded from that take
node tools/footage.mjs install
```

The stand-in crowd, artist and buildings are double-height: colour on top, a matte below, so near layers block far ones. Plain clips on black also work and are screen-blended without that blocking. Clips are re-encoded with ffmpeg.

## Where things are

| File | What it does |
|---|---|
| `src/hero.js` | Camera numbers, layer distances, compositor, beams |
| `src/clock.js` | The shared 120bpm clock |
| `src/interlude.js` | Lyric mask and its expansion |
| `src/arch.js` | Carousel, fog, bloom, reflection |
| `src/tour.js` | Crowd revealed through the hovered row |
| `src/content.js` | Lyric, tracks and dates |
| `tools/review.mjs` | Screenshots at 1440 and 390; `PERF=1` adds frame times |

The render and review tools expect Chrome at its default Windows path; set `CHROME` to change it.
