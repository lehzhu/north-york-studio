// The board he's on. The designs are Skate's own, and each visitor is given one of them: picked at random when they arrive, the same
// whatever trick he's doing and whichever version of the page they get, until they close the tab.
import * as THREE from 'three';
import { surface } from './kit.js';
import { DECKS, drawDeck } from './skate-decks.js';

const picture = (w, h, draw) => { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h; x.translate(w, 0); x.scale(-1, 1); draw(x); const t = surface(new THREE.CanvasTexture(c)); t.anisotropy = 8; return t; }; // he's mirrored, so the drawing is too, and comes out the right way round
const mine = () => {
  const all = Object.keys(DECKS), asked = new URLSearchParams(location.search).get('board'); if (all.includes(asked)) return asked; // ?board=koi, to see a particular one
  let id = null; try { id = sessionStorage.getItem('nys-board'); } catch { /* then it's a new one every time */ }
  if (!all.includes(id)) { id = all[Math.floor(Math.random() * all.length)]; try { sessionStorage.setItem('nys-board', id); } catch { /* as above */ } } return id;
};
export function board(id = mine()) {
  const { ply, wheel, grip } = DECKS[id];
  return { id, ply, wheel, under: picture(512, 2048, (x) => drawDeck(x, id)), top: picture(256, 1024, (x) => { // black grit, with a cut across it showing the deck's colours if it has one
    x.fillStyle = '#161616'; x.fillRect(0, 0, 256, 1024); if (grip) for (const [c, y, t] of [[grip[0], 0.3, 0.018], [grip[1], 0.332, 0.007]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, (y + 0.03) * 1024); x.lineTo(256, (y - 0.03) * 1024); x.lineTo(256, (y - 0.03 + t) * 1024); x.lineTo(0, (y + 0.03 + t) * 1024); x.fill(); }
    const d = x.getImageData(0, 0, 256, 1024), p = d.data, solid = grip ? 0.72 : 1; for (let i = 0; i < p.length; i += 4) { if (Math.random() > 0.15) continue; const l = 14 + Math.random() * 46; for (let k = 0; k < 3; k++) p[i + k] += (l - p[i + k]) * solid; } x.putImageData(d, 0, 0);
  }) };
}
