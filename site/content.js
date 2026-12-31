// Everything the homepage talks about, once. Every direction draws from this list.
//   trick: a take in public/skate/takes.json.   move: what it's called.   deck: the drawing under the board (engine/decks.js)
export const GAMES = [
  { id: 'skate', name: 'North York Skate', say: 'The mouse is your feet. Skate Ashbridges Bay, Vanderhoof and a park of my own, alone or with whoever’s online. Everything he does on this page was recorded in it.', go: ['Play Skate', 'https://skate.parallai.com'], trick: 'tre', move: 'Tre flip' },
  { id: 'curling', name: 'Curling Club', say: 'Curling in the browser, starting at the Ikaluktutiak club in Cambridge Bay, Nunavut. Throw stones against the computer or a friend online.', go: ['Play Curling Club', 'https://curl.parallai.com'], trick: 'boardslide', move: 'Boardslide' },
  { id: 'baseball', name: 'Tabletop Baseball', say: 'One die is the batter, eight dice are the fielders. Flick to hit.', go: ['Play ball', 'https://shuffle.parallai.com'], trick: 'indy', move: 'Indy grab' },
  { id: 'mgk', name: 'mgk', say: 'A quick card game for 3 to 6. Say exactly how many tricks you will take, then try to hit it.', go: ['Play mgk', 'https://mgk.parallai.com'], trick: 'double', move: 'Double kickflip' },
  { id: 'desertwar', name: 'Desertwar', say: 'The Campaign for North Africa, the 1979 board game that covers 111 weeks of war. Two computer staffs fight all of it in seconds. Open any decision, see why, and overrule it.', go: ['Watch the war', 'https://desert.parallai.com'], trick: 'fifty', move: '50-50 grind' },
  { id: 'path', name: 'PATH 2067', say: 'Toronto’s commuters have turned into shawarma. Survive ten rounds under the city, solo or co-op.', go: ['See it on GitHub', 'https://github.com/lehzhu/shawarmazombies'], trick: 'kickflip', move: 'Kickflip' },
];
export const PROJECTS = [
  { id: 'ranger', name: 'Ranger', say: 'Pick a spot and see how far transit will take you. Toronto, New York, Vancouver, Montreal, San Francisco and Paris.', go: ['Open the map', 'https://ranger.parallai.com'], trick: 'manual', move: 'Manual' },
  { id: 'gym', name: 'Gym Desert Map', say: '31% of people in the GTA live more than an 8-minute drive from a full-size gym. This is where.', go: ['Open the map', 'https://gym.parallai.com'], trick: 'heelflip', move: 'Heelflip' },
  { id: 'wiz', name: 'Wiz', say: 'Choose an airline and an aircraft, open the cabin in 3D and sit in any seat.', go: ['Board now', 'https://wiz.parallai.com'], trick: 'melon', move: 'Melon grab' },
  { id: 'orion', name: 'Orion', say: 'Artemis II’s flight around the Moon and home again, traced in 3D.', go: ['Follow the flight', 'https://orion.northyorkstudio.com'], trick: 'halfcab', move: '180 out, 180 back' },
  { id: 'hinge', name: 'Hinge Reviews', say: 'A carousel of real App Store reviews of Hinge from the US and Canada.', go: ['Read the reviews', 'https://hinge.northyorkstudio.com'], trick: 'shove', move: 'Shove-it' },
  { id: 'terry', name: 'Terry', say: 'A skill for Claude Code and Codex that roasts your repo.', go: ['Get roasted', 'https://terry.northyorkstudio.com'], trick: 'hardflip', move: 'Hardflip' },
  { id: 'goblins', name: 'Goblins Calc II', say: 'A keyboard-first calculus tutor that answers your questions with questions.', go: ['Start a problem', 'https://math.parallai.com'], trick: 'varial', move: 'Varial kickflip' },
];
export const ME = [
  { id: 'leon', name: 'Leon Zhu', say: 'I enjoy researching consumer psychology and building agent-based systems. I live in New York. North York Studio is where the rest goes.', go: ['lhzhu.com', 'https://lhzhu.com'], trick: 'ollie', move: 'Ollie' },
  { id: 'work', name: 'Work', say: 'Forward Deployed Engineer at Insight. Before that, engineer at Sapien and at Veris.', go: ['Insight', 'https://insight.com'], more: [['Sapien', 'https://sapien.ai'], ['Veris', 'https://veris.ai']], trick: 'kickerflip', move: 'Kickflip off the ramp' },
  { id: 'writing', name: 'Writing', say: 'Short essays: Fear, Layers, 8 and 80, Two Questions, Canadian Entrepreneurship.', go: ['Read the blog', 'https://lhzhu.com/blog/'], trick: 'nosegrab', move: 'Nosegrab' },
  { id: 'recordings', name: 'Field Recordings', say: 'Street sounds from Hong Kong, and Christmas Eve at Grace Church in New York.', go: ['Listen', 'https://lhzhu.com/stories/'], trick: 'powerslide', move: 'Powerslide' },
  { id: 'contact', name: 'Contact', say: 'bnleonz@gmail.com', go: ['Email', 'mailto:bnleonz@gmail.com'], more: [['GitHub', 'https://github.com/lehzhu'], ['LinkedIn', 'https://www.linkedin.com/in/leon-zhu/'], ['X', 'https://x.com/towheretobegin']], trick: 'shove360', move: '360 shove-it' },
];
export const ALL = [...GAMES, ...PROJECTS, ...ME], byId = Object.fromEntries(ALL.map((q) => [q.id, q]));
