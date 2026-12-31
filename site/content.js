// Everything the homepage talks about, once. Both versions draw from this list, and the build writes it into the HTML.
//   word: what's on the page.   say: what appears under it when you point at it: a few words, no more.   href: where a click goes
//   trick: a take in public/skate/takes.json, done over and over while it's the one you've pointed at
export const ITEMS = [
  { id: 'skate', word: 'Skate', say: 'Your mouse skates', href: 'https://skate.parallai.com', trick: 'tre' },
  { id: 'curling', word: 'Curling', say: 'Play a friend', href: 'https://curl.parallai.com', trick: 'boardslide' },
  { id: 'baseball', word: 'Baseball', say: 'Played with dice', href: 'https://shuffle.parallai.com', trick: 'indy' },
  { id: 'mgk', word: 'mgk', say: 'A card game', href: 'https://mgk.parallai.com', trick: 'double' },
  { id: 'desertwar', word: 'Desertwar', say: '111 weeks of war', href: 'https://desert.parallai.com', trick: 'fifty' },
  { id: 'ranger', word: 'Ranger', say: 'How far transit goes', href: 'https://ranger.parallai.com', trick: 'manual' },
  { id: 'gym', word: 'Gym', say: 'Toronto’s gym deserts', href: 'https://gym.parallai.com', trick: 'heelflip' },
  { id: 'wiz', word: 'Wiz', say: 'Plane seats in 3D', href: 'https://wiz.parallai.com', trick: 'melon' },
  { id: 'orion', word: 'Orion', say: 'Artemis II in 3D', href: 'https://orion.northyorkstudio.com', trick: 'nosegrab' },
  { id: 'hinge', word: 'Reviews', say: 'Hinge, by its users', href: 'https://hinge.northyorkstudio.com', trick: 'shove360' },
  { id: 'leon', word: 'Leon', say: 'That’s me', href: 'https://lhzhu.com', trick: 'kickerflip' },
];
export const byId = Object.fromEntries(ITEMS.map((q) => [q.id, q]));

// what each trick is called, for the ring of the lens
export const CALLED = { kickflip: 'Kickflip', tre: 'Tre flip', boardslide: 'Boardslide', indy: 'Indy', double: 'Double flip', fifty: '50-50', manual: 'Manual', heelflip: 'Heelflip', melon: 'Melon', nosegrab: 'Nosegrab', shove360: '360 shove-it', kickerflip: 'Kickflip' };
