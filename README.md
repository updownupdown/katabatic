# Katabatic

A kite-skiing game for phones. A katabatic wind is one that runs down off an ice sheet; you ride it, under the northern lights.

**Play it:** https://updownupdown.github.io/katabatic/ (made for a phone held sideways, and it can be installed and played offline)

## How it plays

- **Right thumb, the kite.** Slide up and down to keep the kite on the wind line. The line shows where the wind will be over the next few seconds, so you follow it rather than react to it. Flick sideways to loop the kite for a burst.
- **Left thumb, the skis.** Hold to press down: faster on the way down a slope, and winding up for a jump. Let go to jump. Swipe sideways in the air to flip.
- **Flow.** Time in the wind and clean landings build it. The northern lights, the music and your speed all grow with it.
- **Falling short is not the end.** The far side of each chasm is cut into ledges. The lower you land, the longer the climb.

On a computer: up and down arrows fly the kite, left and right loop it, space is the left thumb, A and D flip.

There are eight crossings, each with its own weather, and the long night, a new endless road every day.

## How it's made

Plain JavaScript modules and one 2D canvas. No framework, no build step for development, no images: the ice, the sky, the lights, the music and the wind are all generated.

| File | What it does |
| --- | --- |
| `src/course.js` | Turns a list of phrases (glide, ice, gap, rollers…) into ground and wind that are written together |
| `src/levels.js` | The crossings: colours, weather and phrases |
| `src/sim.js` | The physics, with no drawing in it, plus the bots that test each crossing |
| `src/view.js`, `sky.js`, `weather.js`, `sights.js` | Drawing, and the camera that pulls back before a big jump |
| `src/coach.js` | Lessons that wait for the moment they are needed |
| `src/audio.js` | Wind, skis and music, made live with Web Audio |
| `src/input.js`, `ui.js`, `main.js` | Thumbs, menus and the loop that ties it together |

The lights you gather in the air sit on the path a bot really flew, so every arc is one you can ride.

```sh
npx http-server -c-1 .   # play it locally
npm test                 # bots ride every crossing
npm run probe            # how bots of different skill get on
npm install && npm run shots   # play the whole game in Node and save pictures
```

Add `?stats` to the address to see frame times, `?auto` to watch a bot ride, and `?go=3` to start at the third crossing.

Pushing to `main` runs the tests and publishes to GitHub Pages.

Font: [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License.
