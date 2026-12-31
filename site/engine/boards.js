// The drawings, ready to go under the board (or on a wall)
import * as THREE from 'three';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/grenze-gotisch/latin-700.css'; // the lettering printed on them
import { DECKS, deckOf, drawDeck } from './decks.js';
const made = new Map();
export const lettering = () => Promise.all([document.fonts.load('900 40px "Archivo Variable"'), document.fonts.load('700 40px "Grenze Gotisch"')]).catch(() => {});
export function board(id) {
  id = deckOf(id); if (made.has(id)) return made.get(id); const c = document.createElement('canvas'); c.width = 384; c.height = 1536; const x = c.getContext('2d'); x.translate(384, 0); x.scale(-1, 1); drawDeck(x, id, 0.75); // he's mirrored, so the drawing is too, and comes out the right way round
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const b = { id, map, ply: DECKS[id].ply, inks: DECKS[id].inks }; made.set(id, b); return b;
}
export function deckCanvas(id, k, shape = true) { const c = document.createElement('canvas'); c.width = Math.round(512 * k); c.height = Math.round(2048 * k); drawDeck(c.getContext('2d'), deckOf(id), k, shape); return c; }
