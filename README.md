# Katabatic

A kite-skiing game for phones. A katabatic wind is one that runs down off an ice sheet; you ride it, under the northern lights.

**Play it:** https://updownupdown.github.io/katabatic/ (made for a phone held sideways, and it can be installed and played offline)

## How it plays

- **Right thumb, the kite.** Low, it pulls you along and you hug the snow. High, it lifts your weight and you fly, slowing down all the while. The kite feels your own speed, so speed gathered low is what buys a big lift when you swing it up: over a chasm, over a hill, onto a bridge. Flick sideways to loop the kite for a burst.
- **Left thumb, the skis.** Hold to press down, let go to jump. While you hold, slide forward to tuck and go faster, or back to dig in: slower, but a higher jump. In the air the same slide turns you, so your skis can meet the slope.
- **Signs.** Arrows stand where you jump. A flag stands where you come down from a wide chasm or a high cliff. Loose flakes go as fast as the wind, which pulls a little harder in a gust.
- **Trouble.** Chasms, crevasses and standing ice each cost a rope, and you have three. The far side of a chasm has a ledge or two, so a near miss costs speed and nothing else. Arches and icicles catch a high kite.
- **Ice underfoot.** Blue ice is the fastest, black ice is half as slippery. Neither ever breaks. Deep snow drags.
- **Flow.** Speed, clean landings and lights build it. The northern lights and the music grow with it, and a full measure earns a rope back.

On a computer: up and down arrows fly the kite, left and right loop it, space is the left thumb, A and D lean.

## The physics

One force, along the lines: `kiteForce` in `src/sim.js`. Its size goes with the square of the wind in the kite, which is the crosswind plus your own speed. The angle of the kite shares it between forward and up, lift costs drag, and sweeping the kite adds a short surge. The rest is gravity on the slope, weight on the skis (more in a dip, less over a crest, none when the kite carries you), snow and ice friction in step with that weight, and air drag. `node tools/compare.mjs` prints what a low and a high kite do on the same ground.

There are eight crossings, each with its own weather, and the long night, a new endless road every day.

## How it's made

Plain JavaScript modules and one 2D canvas. No framework, no build step for development, no images: the ice, the sky, the lights, the music and the wind are all generated.

| File | What it does |
| --- | --- |
| `src/course.js` | Turns a list of phrases (hills, gap, bridge, black ice…) into ground and trouble |
| `src/levels.js` | The crossings: colours, weather and phrases |
| `src/sim.js` | The physics, with no drawing in it |
| `src/bot.js` | Riders that lay out the lights, play the title screen and test each crossing |
| `src/looks.js` | The light, weather and land of each place |
| `src/view.js`, `sky.js`, `scenery.js`, `weather.js`, `sights.js` | Drawing, and the camera that pulls back before a big jump |
| `src/drama.js` | The big moments: avalanche, breaking ice, the cave, rising air, and the finds |
| `src/relics.js` | What the Vesper party left behind, three things on each crossing |
| `src/ghost.js` | Your fastest ride, kept to race against, with the gap at each quarter of the way |
| `src/moves.js` | The guide: every move, shown by the real physics, with snow to practise it on |
| `src/coach.js` | Lessons that wait for the moment they are needed |
| `src/audio.js`, `tunes.js` | Wind, skis and the music of each place, made live with Web Audio |
| `src/icons.js` | One set of line icons for the menus, the medals and the finds |
| `src/input.js`, `ui.js`, `main.js` | Thumbs, menus and the loop that ties it together |

The lights you gather in the air sit on the path a bot really flew, so every arc is one you can ride.

```sh
npx http-server -c-1 .   # play it locally
npm test                 # bots ride every crossing
npm run riders           # how riders of different skill get on
npm install && npm run shots   # play a crossing by touch in Node and save pictures
```

Add `?stats` to the address to see frame times, `?auto` to watch a bot ride, and `?go=3` to start at the third crossing.

Pushing to `main` runs the tests and publishes to GitHub Pages.

Font: [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License.
