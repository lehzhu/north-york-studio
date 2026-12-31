# North York Studio

The homepage is a skater who never stops. He rolls down the left of the screen through an endless North York, doing the same trick over and over as cones, rails and ramps keep coming, like a platform game. Point at a project on the right and he changes trick, on that project's own board, and a line under its name says what it is. Click it and it opens.

He isn't animated by hand. Every push, flip and grind was performed in [North York Skate](https://skate.parallai.com) by its physics, written down sixty times a second, and is played back here. So a first visit downloads under 2 MB, with no physics engine in it. The film it replaces was 135 MB.

## Four directions, one to keep

`home.html` currently holds four versions of the page. In local dev and in the preview build a bar at the top switches between them (or press 1 to 4). Without the bar, the first is shown.

| | |
|---|---|
| `#blue-hour` | The drone film from down on the street, with the projects as its end credits |
| `#plaza` | A strip mall parking lot at dusk. The projects are tenants on the pylon sign |
| `#deck-wall` | A skate shop's wall. Every project is a board, and the world is printed in its colours |
| `#fisheye` | A filmer's lens on a white page, with the list wrapped round it |

Once one is chosen, delete the other folders in `site/versions/`, the bar in `site/main.js`, and whatever in `public/skate/` nothing uses any more.

## Where things are

- `site/content.js`: every project: its one word, its one line, its link and its trick. All four directions read this one list, and the build writes it into the HTML too, for search engines and anyone without JavaScript
- `site/engine/`: the skater and his course (`rider.js`), the parallax, the sound, the deck drawings, and pieces of scenery
- `site/versions/`: each direction's world (`world.js`), page (`index.js`) and look (`style.css`)
- `public/skate/`: the baked skater and takes, and pictures cut from the drone film
- `archive/drone/`: the previous homepage, whole, with how to bring it back
- `src/index.js`: the Worker. `northyorkstudio.com` → `home.html`, `terry.northyorkstudio.com` → `index.html`; HTTP and `www` redirect to `https://northyorkstudio.com`

## How the loop works

He does the trick, pushes once to get the speed back, and does it again, for as long as the page is open. Every take starts and ends in the same stance, so any one can follow any other. At the start of each trick `rider.js` works out how far away the next three are and stands a ramp, a rail or a cone at each, so it reaches him exactly when he needs it.

On a touch screen there's nothing to hover with, so he goes through the projects by himself, twice round each. A tap opens one.

The loop also runs for people whose computers ask for reduced motion, because without it there's no page. Pause is always on screen.

## Commands

- `npm run dev`: local dev server; the homepage is at `/home.html`
- `npm run build`: production build to `dist/`
- `npm run build:preview`: one self-contained page in `dist-preview/`, with the switching bar. Put the music at `preview-media/media/music.mp3` first if you want to hear it
- `npm run deploy`: build and deploy to Cloudflare

## Deployment

Every push to `main` deploys automatically through Cloudflare Workers Builds (build `npm run build`, deploy `npx wrangler deploy`). To deploy by hand, with Node 22.19 or newer: `npx wrangler login`, then `npm run deploy`.

### The music

It's the drone film's own soundtrack. Like the film it lives in R2 (`nys-media`), not in this repo. Copy it out of the film without re-encoding, and put it beside it, once:

```sh
curl -o video1.mp4 https://northyorkstudio.com/media/video1.mp4
ffmpeg -i video1.mp4 -vn -c:a copy music.m4a
npx wrangler r2 object put nys-media/music.m4a --file music.m4a --remote
```

Until that's done the page plays the sound from the film itself, which works but downloads far more than it needs.

## Changing a trick, or adding one

The takes are listed in `tools/takes/takes.mjs`, as keys and mouse flicks. With Skate's dev server running on port 5179:

```sh
npm i --no-save playwright sharp meshoptimizer @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions
node tools/takes/record.mjs     # performs them, and says which came off
node tools/takes/bake.mjs       # the skater, his shoes and the board
node tools/takes/build.mjs      # → public/skate/rider.glb and takes.json
```

`tools/film`, `tools/trees` and `tools/plaza` remake the towers and skies, the trees, and the row of shops.

## Credits

- Skater: "Man in T-Shirt and Jeans" from [Grab3D](https://grab3d.com/models/characters/man-in-t-shirt/), CC0
- Concrete: Concrete Floor 02 from [Poly Haven](https://polyhaven.com/a/concrete_floor_02), CC0
- Fonts: Radio Canada Big, National Park, Archivo and the plaza's sign lettering, all from Google Fonts under the SIL Open Font License
