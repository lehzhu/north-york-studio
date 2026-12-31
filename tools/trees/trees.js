const src = await (await fetch('/src/character.js')).text(), THREE = await import(src.match(/"(\/node_modules\/\.vite\/deps\/three\.js\?v=[^"]+)"/)[1]);
const all = []; window.__scene.traverse((o) => { if (o.isInstancedMesh && o.material.vertexColors && o.material.alphaTest > 0.4 && o.geometry.index.count === 620 * 6) all.push(o); }); let trunk = null; const kids = window.__scene.children; for (const o of all) { const i = kids.indexOf(o); trunk ??= kids[i + 1]; }
const W = 640, H = 655, gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(W, H); gl.outputColorSpace = THREE.SRGBColorSpace; gl.setClearColor(0, 0);
const cam = new THREE.OrthographicCamera(-4.2, 4.2, 8.5, -0.1, 0.1, 40); cam.position.set(0, 0, 15);
const shots = {}; for (const mode of ['soft', 'sun']) {
  const s = new THREE.Scene(); if (mode === 'soft') s.add(new THREE.HemisphereLight('#ffffff', '#39404a', 3.1)); else { const d = new THREE.DirectionalLight('#fff3dc', 4.2); d.position.set(-6, 9, 5); d.castShadow = true; Object.assign(d.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); d.shadow.mapSize.set(1024, 1024); d.target.position.set(0, 4, 0); s.add(d, d.target, new THREE.HemisphereLight('#c9dcff', '#5d6048', 1.9)); gl.shadowMap.enabled = true; }
  const mat = all[0].material.clone(); mat.onBeforeCompile = all[0].material.onBeforeCompile; mat.alphaToCoverage = false; const bark = trunk.material.clone(); bark.map = null; bark.color.set('#4a4038');
  [[0, 0.3, 1], [1, 1.2, 1], [0, 2.7, 1.06], [1, 4.1, 0.94]].forEach(([k, turn, sy], i) => { const g = new THREE.Group(), l = new THREE.Mesh(all[k % all.length].geometry, mat), t = new THREE.Mesh(trunk.geometry, bark); l.castShadow = l.receiveShadow = mode === 'sun'; g.add(l, t); g.rotation.y = turn; g.scale.set(1.1, sy, 1.1); s.add(g); gl.render(s, cam); shots[`${mode}${i}`] = gl.domElement.toDataURL('image/png'); g.removeFromParent(); });
}
window.__trees = shots;
