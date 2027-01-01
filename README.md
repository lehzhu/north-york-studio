# North York Studio

The homepage is a skater who never stops. He rolls down the left of the screen through an endless North York, in whatever weather and light Toronto has that minute, doing the same trick over and over as cones, rails and ramps keep coming, like a platform game. Point at a project on the right and he changes trick. Click it and it opens, over the street.

He isn't animated by hand. Every push, flip and grind was performed in [North York Skate](https://skate.parallai.com) by its physics, written down sixty times a second, and is played back here. So there's no physics engine to download: a first visit is about half a megabyte on a phone, and under one on a computer. His board is one of Skate's own designs, picked at random when you arrive and kept until you close the tab, whatever he does and whichever version you get. `?board=koi` asks for one. The film it replaces was 135 MB.

## Two versions that take turns

| | |
|---|---|
| `#blue-hour` | A quiet street with a plaza's sign beside it. The projects are the tenants, and the sign lights up after dark. It's as big as it can be without covering him or what he's riding, whatever shape the window is |
| `#fisheye` | A filmer's lens standing on a typed page, with the list round it. The lens is a real object (`lens.js`): cut metal, a rubber focusing ring, and a front glass that bulges, with the picture in it and a window reflected across it. It turns to follow the cursor, and the ring's red dot comes round to the name you point at. The half circle turns everything the other way round, silver lens and all, and it stays that way next time. Point at the top of the lens to read what the trick's called |

Your first visit is a coin toss, and every visit after that gets the other one, so a reload always swaps them. A few lines in `home.html` decide, before anything's drawn, and only that version's street is downloaded. Adding the name to the address (`/#fisheye`) asks for one.

## While it's loading

The names come first. They're up, in their own lettering, and can be pressed, long before there's a skater, and nothing on the page moves when he arrives.

1. **The HTML** is the whole page, as far as the names: its code, its styles and its lettering are written into it by the build (`vite.config.mjs`), so there's nothing else to wait for. Each name on the sign has a typeface to itself, cut down to the letters in it (`tools/letters.py`). At the top of it is the street, out of focus: six pictures of a few hundred bytes each (`site/first/`), for each version by day and by night. So there's never an empty page.
2. **The street's code** is next, and it's most of the download, because three.js is in it. Nothing above needs it, and the build stops if something starts to. What three.js can do that isn't done here is left out (`trimmed` in `vite.config.mjs`), and the build stops if that ever includes something that is. If it doesn't arrive, the page tries once more.
3. **Him and the ground** come while the street's being built. A small screen, or a slow line, gets lighter ones (`site/engine/files.js`). He brings the two takes he starts with, and the other tricks follow once he's on screen.
4. **Everything else waits** until he is: which projects can open inside the page (unless someone goes for one sooner), the weather menu's lettering, and what the other version needs, since that's next. None of the projects are loaded until one's opened.

Nothing holds the page up while it's getting ready, so a tap is always answered (`show` in `site/engine/stage.js`). Every job is cut into pieces of a few milliseconds with a breath between them (`breath` in `site/engine/bits.js`): a strip of road, a few branches of a tree, one surface to the graphics card. The shaders are all built side by side before anything's drawn, not one after another as each is first needed, and then everything is drawn once, very small, one thing at a time. Even the speed check times frames that were going to be drawn anyway. It leaves marks (`nys …`) in the browser's performance timeline at every step.

Everything the build makes has a fingerprint in its name, and the Worker tells browsers to keep it for good, so a second visit only asks for the HTML. Code is packed once, in the build, as small as it'll go, and the Worker sends that.

## The weather

It's Toronto's, live. The sun is where it really is over North York (`site/engine/toronto.js` works it out), and the rest is what [Environment Canada](https://weather.gc.ca) says: cloud, rain, snow, fog, wind, and how much snow is on the ground. The page asks for it every ten minutes at `/weather.json`, which the Worker puts together from two of their feeds (`src/weather.js`) and keeps for five. If they don't answer, it's a fair day, with the sun still in the right place.

The sign next to pause says what it's like out. Hover over it and he waits while you leave it live, or pick a time of day or a weather. Nothing changes until you press Save. Then a picture of how it was stays up while the new one is got ready behind it, and one fades into the other, so nothing sticks (`stage.js`).

Everything is lit by that, and nothing is painted on (`site/engine/light.js`). One table says what colour the sky, the clouds and the sun are at every height of the sun, and at five below the horizon it's the sky from the drone film. Street lamps come on as it gets dark, one at a time, and light the ground, the trees and him. Windows do too. Rain wets the road and the road shows the street in it (`ground.js`), snow settles on what's not been driven on, and the trees are in leaf when Toronto's are (`trees.js`).

## On a slow machine

When the page opens it times a few whole frames, and it goes on watching. First it draws fewer dots. If that's not enough, the weather is left out and its sign goes away. If it still can't keep up, he's a picture: caught in the middle of the trick, and a new one when you point at something else. Play sets him going anyway. A machine that was only busy gets everything back a few seconds later. `?spec=full`, `light` or `still` asks for one of the three, and `npm run dev` always gives the full one.

## Opening a project

It opens right there: its own site in a frame, under a bar that closes it or gives it a tab of its own (`site/inside.js`). The street isn't drawn while it's open, so a game gets the whole machine. It has an address, like `/curl`, so Back closes it and you can link to it. Cmd- or Ctrl-click still opens a new tab.

A site has to allow being framed. The Worker asks each one, at most every five minutes (`src/frames.js`, answered at `/frames.json`), and one that says no, or doesn't answer, opens in a new tab instead. To allow it, a site sends no `X-Frame-Options`, and has `frame-ancestors 'self' https://northyorkstudio.com` in its `Content-Security-Policy`. Leon always gets a tab of its own (`apart` in `site/content.js`), because it's mostly links to GitHub, LinkedIn and X, and those don't open in frames.

What a game saves while it's in the frame is kept separate from what it saves on its own site. Browsers do that, and a page can't change it.

## Where things are

- `site/content.js`: every project: its one word, its link and its trick. Both versions read this one list, and the build writes it into the HTML too, for search engines and anyone without JavaScript
- `site/main.js`, `site/app.js`, `site/site.css`: what both versions share, without three.js
- `site/engine/`: the skater and his course (`rider.js`), the light and the weather, the parallax, the sound, Skate's boards (`skate-decks.js`, a copy of the game's own file), and pieces of scenery
- `site/versions/`: each version's world (`world.js`), page (`index.js`) and look (`style.css`)
- `site/skater/`: him and his takes, baked. `site/street/`: the concrete and the trees. `site/letters/`: the lettering. `site/first/`: the street out of focus
- `archive/drone/`: the previous homepage, whole, with how to bring it back
- `src/index.js`: the Worker. `northyorkstudio.com` (and `/curl` and the rest) → `home.html`, `/weather.json`, `/frames.json`; `terry.northyorkstudio.com` → `index.html`; HTTP and `www` redirect to `https://northyorkstudio.com`

## How the loop works

He does the trick, pushes once to get the speed back, and does it again, for as long as the page is open. Every take starts and ends in the same stance, so any one can follow any other, and he only changes trick where the two poses match. At the start of each trick `rider.js` works out how far away the next three are and stands a ramp, a rail or a cone at each, so it reaches him exactly when he needs it.

Nothing in the street vanishes while you can see it. Each lamp, tree and tower is only sent round to the front once it's out of the picture, or in Fisheye, where the lens sees to the end of the street, once it has turned into the haze, which is the colour of the sky right behind it.

On a touch screen there's nothing to hover with, so he goes through the projects by himself, twice round each. A tap opens one.

The loop also runs for people whose computers ask for reduced motion, because without it there's no page. Pause is always on screen.

## Commands

- `npm run dev`: local dev server; the homepage is at `/home.html`
- `npm run build`: production build to `dist/`
- `npm run build:preview`: one self-contained page in `dist-preview/`. Put the music at `preview-media/media/music.mp3` first if you want to hear it
- `npm run deploy`: build and deploy to Cloudflare

## Deployment

Every push to `main` deploys automatically through Cloudflare Workers Builds (build `npm run build`, deploy `npx wrangler deploy`). To deploy by hand, with Node 22.19 or newer: `npx wrangler login`, then `npm run deploy`.

### The music

It's the drone film's own song, off until someone presses the speaker, and the only sound there is. It has a file of its own, 4.5 MB where the film is 135. Like the film it lives in R2 (`nys-media`), not in this repo. If it ever has to be put back:

```sh
curl -o video1.mp4 https://northyorkstudio.com/media/video1.mp4
ffmpeg -i video1.mp4 -vn -q:a 4 music.mp3
npx wrangler r2 object put nys-media/music.mp3 --file music.mp3 --content-type audio/mpeg --remote
```

## Changing a trick, or adding one

The takes are listed in `tools/takes/takes.mjs`, as keys and mouse flicks. With Skate's dev server running on port 5179:

```sh
npm i --no-save playwright sharp meshoptimizer @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions
node tools/takes/record.mjs     # performs them, and says which came off
node tools/takes/bake.mjs       # the skater, his shoes and the board
node tools/takes/build.mjs      # cleans them up → site/skater/: him, him for phones, the other tricks, and takes.json
```

What the game writes down is right for the game, seen from behind. `polish.mjs` makes it hold up close to: wheels on the ground and square to the ramp, trucks locked on the ledge, deck on the rail, hands where each grab goes, nothing that jumps.

`tools/trees` remakes the trees, and `node tools/street/build.mjs` the sizes they and the concrete are sent in. With the dev server running on port 5180, `node tools/first.mjs` retakes the street out of focus, and `node tools/share.mjs` the link-preview picture (`public/share.jpg`).

## Changing a name

They're in `site/content.js`. The lettering only has the letters it needs, so change the name in `tools/letters.py` too, and run that. Its first lines say what it needs.

## Credits

- Weather: Environment and Climate Change Canada's [open data](https://api.weather.gc.ca)
- Skater: "Man in T-Shirt and Jeans" from [Grab3D](https://grab3d.com/models/characters/man-in-t-shirt/), CC0
- Concrete: Concrete Floor 02 from [Poly Haven](https://polyhaven.com/a/concrete_floor_02), CC0
- Fonts: Archivo, Besley, Alfa Slab One, Grenze Gotisch, Overpass, Michroma, Anton, Racing Sans One and Young Serif, under the SIL Open Font License; Yellowtail and Special Elite, under Apache 2.0. All from Google Fonts, by way of [Fontsource](https://fontsource.org)
