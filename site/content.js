// Everything the homepage links to, once. Both versions draw from this list, and the build writes it into the HTML.
//   word: what's on the page.   href: where a click goes.   trick: a take in public/skate/takes.json, done over and over while it's
//   the one you've pointed at.   apart: always gets a tab of its own, instead of opening here
export const ITEMS = [
  { id: 'skate', word: 'Skate', href: 'https://skate.parallai.com', trick: 'tre' },
  { id: 'curl', word: 'Curl', href: 'https://curl.parallai.com', trick: 'boardslide' },
  { id: 'shuffle', word: 'Shuffle', href: 'https://shuffle.parallai.com', trick: 'indy' },
  { id: 'magic', word: 'Magic', href: 'https://mgk.parallai.com', trick: 'double' },
  { id: 'desert', word: 'Desert', href: 'https://desert.parallai.com', trick: 'fifty' },
  { id: 'ranger', word: 'Ranger', href: 'https://ranger.parallai.com', trick: 'manual' },
  { id: 'gym', word: 'Gym', href: 'https://gym.parallai.com', trick: 'heelflip' },
  { id: 'wiz', word: 'Wiz', href: 'https://wiz.parallai.com', trick: 'melon' },
  { id: 'reviews', word: 'Reviews', href: 'https://hinge.northyorkstudio.com', trick: 'shove360' },
  { id: 'leon', word: 'Leon', href: 'https://lhzhu.com', trick: 'kickerflip', apart: true }, // GitHub, LinkedIn and X won't open in a frame, and it's mostly links to those
];
export const byId = Object.fromEntries(ITEMS.map((q) => [q.id, q]));

// what each trick is called: it's cut into the ring of the lens, over the top, where you point to read it
export const CALLED = { kickflip: 'Kickflip', tre: 'Tre flip', boardslide: 'Boardslide', indy: 'Indy', double: 'Double flip', fifty: '50-50', manual: 'Manual', heelflip: 'Heelflip', melon: 'Melon', shove360: '360 shove-it', kickerflip: 'Kickflip' };
