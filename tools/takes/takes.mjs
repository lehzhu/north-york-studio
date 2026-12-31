// Every take: how fast he starts, what's pressed when (ms), and what's in his way. from, to: seconds of it to keep. fps: 60 unless said.
//   keys: 'down'/'up' a key; 'flick' the mouse (dx, over how long, dy); 'rear' the back foot; 'right' the grab button
// They're played by Skate's own physics, so a take can fail. goal: what it has to be called for it to count; tries: how many goes it gets.
const jump = (from, to) => [[from, 'down', 'Space'], [to, 'up', 'Space']], FLAT = { v: 3.5, long: 2300 }, RAMP = [3.5, 2.3, 0.58]; // where a ramp starts, how long, how high
const ramp = { v: 4.9, long: 3100, ramp: RAMP, surface: `const [a, L, H] = [${RAMP}]; return z > a && z < a + L ? (z - a) * H / L : 0;` }, air = [...jump(380, 1010)];
export const TAKES = [
  { name: 'cruise', v: 3.5, long: 8600, loop: 0.6, fps: 30, keys: [[1500, 'down', 'KeyA'], [1720, 'up', 'KeyA'], [2300, 'down', 'KeyD'], [2560, 'up', 'KeyD'], [4300, 'down', 'KeyD'], [4480, 'up', 'KeyD'], [5100, 'down', 'KeyA'], [5320, 'up', 'KeyA']] },
  { name: 'push', v: 3, long: 4400, fps: 30, keys: [[150, 'down', 'KeyW'], [2500, 'up', 'KeyW']] },
  { name: 'push1', v: 3.2, long: 2600, fps: 30, keys: [[150, 'down', 'KeyW'], [900, 'up', 'KeyW']] },
  { name: 'ollie', v: 3.4, long: 2300, from: 0.2, goal: 'ollie', keys: jump(300, 800) },
  { name: 'kickflip', v: 3.4, long: 2300, from: 0.2, goal: 'kickflip', keys: [...jump(300, 810), [845, 'flick', -170, 60]] },
  { name: 'heelflip', ...FLAT, long: 2200, from: 0.15, goal: 'heelflip', keys: [...jump(260, 770), [805, 'flick', 170, 60]] },
  { name: 'shove', ...FLAT, long: 2200, from: 0.15, goal: 'shove-it', keys: [...jump(260, 770), [620, 'rear', true], [650, 'flick', -140, 60], [730, 'rear', false]] },
  { name: 'shove360', ...FLAT, from: 0.1, goal: '360 shove-it', keys: [...jump(180, 770), [560, 'rear', true], [580, 'flick', -345, 110], [715, 'rear', false]] },
  { name: 'varial', ...FLAT, from: 0.1, goal: 'varial', keys: [...jump(180, 770), [600, 'rear', true], [620, 'flick', 150, 70], [715, 'rear', false], [805, 'flick', -170, 60]] },
  { name: 'tre', ...FLAT, long: 2400, from: 0.1, goal: 'tre flip', tries: 4, keys: [...jump(180, 770), [580, 'rear', true], [600, 'flick', 345, 90], [715, 'rear', false], [805, 'flick', -170, 60]] },
  { name: 'double', ...FLAT, long: 2400, from: 0.1, goal: 'double kickflip', tries: 6, keys: [...jump(180, 770), [790, 'flick', -820, 70]] },
  { name: 'hardflip', ...FLAT, from: 0.1, goal: 'hardflip', keys: [...jump(180, 770), [600, 'rear', true], [620, 'flick', -150, 70], [715, 'rear', false], [805, 'flick', -170, 60]] },
  { name: 'halfcab', v: 3.8, long: 4000, from: 0.15, goal: '180', keys: [...jump(260, 760), [740, 'down', 'KeyA'], [920, 'up', 'KeyA'], ...jump(2150, 2650), [2630, 'down', 'KeyD'], [2810, 'up', 'KeyD']] },
  { name: 'manual', v: 3.7, long: 3100, fps: 30, goal: 'manual', tries: 6, keys: [[350, 'down', 'ShiftLeft'], [2350, 'up', 'ShiftLeft']] },
  { name: 'powerslide', v: 5.2, long: 2600, fps: 30, keys: [[350, 'down', 'KeyS'], [900, 'up', 'KeyS']] },
  { name: 'fifty', v: 4, long: 3300, goal: '50-50', tries: 10, rails: [{ a: [0, 0.42, 4.3], b: [0, 0.42, 7.7] }], keys: jump(430, 850) },
  { name: 'boardslide', v: 4, long: 3200, goal: 'boardslide', tries: 10, rails: [{ a: [0, 0.4, 4.3], b: [0, 0.4, 7.4] }], keys: [...jump(430, 850), [1040, 'down', 'KeyA'], [1360, 'up', 'KeyA']] },
  { name: 'indy', ...ramp, goal: 'indy', tries: 3, keys: [...air, [1240, 'right', true], [1830, 'right', false]] },
  { name: 'melon', ...ramp, goal: 'melon', tries: 3, keys: [...air, [1220, 'right', true], [1230, 'flick', -90, 60], [1830, 'right', false]] },
  { name: 'nosegrab', ...ramp, goal: 'nosegrab', tries: 3, keys: [...air, [1220, 'right', true], [1230, 'flick', 0, 60, -90], [1830, 'right', false]] },
  { name: 'kickerflip', ...ramp, v: 4.7, goal: 'kickflip', tries: 3, keys: [...jump(380, 1050), [1085, 'flick', -170, 60]] },
];
