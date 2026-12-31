# The drone homepage

What northyorkstudio.com was until the skater moved in: a looping drone film of North York, scaled to 130% of the window, that leans away from the cursor.

Nothing here is built or deployed. It's kept whole so it can come back.

- `home.html`, `home.css`, `home.js`, `poster.jpg`: the page, exactly as it was
- The film (`video1.mp4`, 135 MB, 3:47) is still in the `nys-media` R2 bucket, and the Worker still serves it at `/media/video1.mp4`

## Bring it back

```sh
cp archive/drone/home.html archive/drone/home.css archive/drone/home.js .
npm run build
```

`/poster.jpg` is still in `public/`, so nothing else has to change.

## What lives on in the new page

- The parallax: same easing and the same mouse, touch and tilt handling, in `site/engine/parallax.js`
- The music: the film's own soundtrack, copied out without re-encoding
- The towers, the lights along the horizon and the skies in Blue hour and Plaza are cut from its frames
