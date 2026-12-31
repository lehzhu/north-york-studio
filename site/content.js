// Everything the homepage talks about, once. Every direction draws from this list, and the build writes it into the HTML.
//   word: what's on the page.   say: what appears under it when you point at it (keep it to one short line).   href: where a click goes
//   trick: a take in public/skate/takes.json, done over and over while it's the one you've pointed at
export const ITEMS = [
  { id: 'skate', word: 'Skate', say: 'Skateboarding. The mouse is your feet.', href: 'https://skate.parallai.com', trick: 'tre' },
  { id: 'curling', word: 'Curling', say: 'Curling against the computer or a friend.', href: 'https://curl.parallai.com', trick: 'boardslide' },
  { id: 'baseball', word: 'Baseball', say: 'Tabletop baseball with nine dice.', href: 'https://shuffle.parallai.com', trick: 'indy' },
  { id: 'mgk', word: 'mgk', say: 'A quick card game for 3 to 6.', href: 'https://mgk.parallai.com', trick: 'double' },
  { id: 'desertwar', word: 'Desertwar', say: 'A 111-week war, fought in seconds.', href: 'https://desert.parallai.com', trick: 'fifty' },
  { id: 'ranger', word: 'Ranger', say: 'How far transit gets you in six cities.', href: 'https://ranger.parallai.com', trick: 'manual' },
  { id: 'gym', word: 'Gym', say: 'Where in the GTA you’re far from one.', href: 'https://gym.parallai.com', trick: 'heelflip' },
  { id: 'wiz', word: 'Wiz', say: 'Pick a plane and sit in any seat, in 3D.', href: 'https://wiz.parallai.com', trick: 'melon' },
  { id: 'orion', word: 'Orion', say: 'Artemis II around the Moon, in 3D.', href: 'https://orion.northyorkstudio.com', trick: 'nosegrab' },
  { id: 'hinge', word: 'Hinge', say: 'Real App Store reviews of Hinge.', href: 'https://hinge.northyorkstudio.com', trick: 'shove360' },
  { id: 'leon', word: 'Leon', say: 'I made all of these.', href: 'https://lhzhu.com', trick: 'kickerflip' },
];
export const byId = Object.fromEntries(ITEMS.map((q) => [q.id, q]));

// what each trick is called, for the places in the scenery that say so
export const CALLED = { kickflip: 'Kickflip', tre: 'Tre flip', boardslide: 'Boardslide', indy: 'Indy', double: 'Double', fifty: '50-50', manual: 'Manual', heelflip: 'Heelflip', melon: 'Melon', nosegrab: 'Nosegrab', shove360: '360 shove-it', kickerflip: 'Kickflip' };
