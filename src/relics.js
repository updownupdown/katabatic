// What the Vesper party left behind: three things on every crossing, each where only a good line reaches.
// `how` says what kind of place it is in, and doubles as the hint until you have found it.
// Icons are line drawings on a 24 by 24 square.
export const HOW = { sky: 'Under a balloon, high over a chasm', far: 'Under a balloon, a long glide out', deck: 'Up on the high road', low: 'Down on the low road', ledge: 'On the lowest ledge of a chasm', roof: 'Near the roof of the cave' };

export const RELICS = {
  'first-light': [
    { name: 'Instrument box', note: 'Thermometer, barometer, and a card: “If found, tell us how high it went.”', icon: 'M4 8h16v11H4zM4 12h16M9 8V5h6v3M8 15.5h3M14 15.5h2' },
    { name: 'Tin of biscuits', note: 'Unopened. Somebody scratched “for the way back” into the lid.', icon: 'M5 8c0-2 14-2 14 0v9c0 2-14 2-14 0zM5 8c0 2 14 2 14 0M9 14h6' },
    { name: 'Left ski', note: 'Ash, hand-waxed. The right one is a few crossings further on.', icon: 'M4 20 17 7c2-2 2-3 3-4M6 21.5 19 8.5M10.5 13.5l2 2' },
  ],
  moonrise: [
    { name: 'Star chart', note: 'Pinholes where the stars go. Held to the moon, it still works.', icon: 'M4 5h16v14H4zM8 9h.1M12 8h.1M16 11h.1M10 14h.1M15 15h.1M8 9l4-1 4 3-1 4-5-1z' },
    { name: 'Cave lantern', note: 'A little oil left. They slept in here for three nights.', icon: 'M9 6h6l2 4v8H7v-8zM10 6V4h4v2M12 11c2 2 1.500 4 0 4s-2-2 0-4M8 21h8' },
    { name: 'Right mitten', note: 'Knitted, thumb repaired twice, by two different people.', icon: 'M8 20v-8c0-7 8-7 8 0v8zM16 13c3-3 5 0 3 2l-3 3M8 17h8' },
  ],
  'green-road': [
    { name: 'Ship’s bell', note: 'From the Vesper, which is still where the ice left her.', icon: 'M6 17c2-2 1-10 6-10s4 8 6 10zM12 7V4M10.500 20h3M9 4h6' },
    { name: 'Log book', note: '“The lights again. Nobody wanted to go below, so nobody did.”', icon: 'M5 4h11c2 0 3 1 3 3v13H8c-2 0-3-1-3-3zM5 17c0-2 1-3 3-3h11M9 8h6' },
    { name: 'Brass compass', note: 'It points at the lights now, whatever you do.', icon: 'M12 3a9 9 0 1 0 .1 0M12 7l2 5-2 5-2-5zM12 1.500v2' },
  ],
  spindrift: [
    { name: 'Snow goggles', note: 'Carved from bone, with slits the width of a match.', icon: 'M3 9h18v5c0 2-6 2-7 0h-4c-1 2-7 2-7 0zM6 11.500h4M14 11.500h4' },
    { name: 'Ice axe', note: 'Left standing in the snow, as if for a minute.', icon: 'M6 21 15 7M9 5c4-2 8 0 10 5M15 7l2-3' },
    { name: 'Roll of film', note: 'Eight pictures. Seven are of the same dog.', icon: 'M5 6h8v13H5zM7 3.500h4V6M13 9h7v7h-7M15 9v1.500M18 9v1.500M15 14.500V16M18 14.500V16' },
  ],
  'sea-smoke': [
    { name: 'Message in a bottle', note: '“All well. Ice moving. Whale came to look at us.”', icon: 'M10 3h4v4l2 3v11H8V10l2-3zM10.500 13h3v5h-3z' },
    { name: 'Harmonica', note: 'One note sticks. They must have played around it.', icon: 'M3 8h18v8H3zM3 12h18M7 12v4M11 12v4M15 12v4M18 12v4' },
    { name: 'Tide table', note: 'Pencilled in the margin: “wrong, wrong, wrong, lovely, wrong.”', icon: 'M5 3h14v18H5zM8 8c2-2 3 2 5 0s2 0 3 0M8 12c2-2 3 2 5 0s2 0 3 0M8 16h8' },
  ],
  'long-snow': [
    { name: 'Sledge bell', note: 'So the last person could hear where the first one was.', icon: 'M12 5a6 6 0 1 0 .1 0M7 13h10M12 13v4M10 5c0-3 4-3 4 0' },
    { name: 'Tea kettle', note: 'Dented to exactly the shape of the stove it lived on.', icon: 'M6 11h11v8H6zM17 13l4-3M9 11V8h5v3M6 9c0-7 11-7 11 0' },
    { name: 'Carved owl', note: 'Someone had a lot of evenings, and one good knife.', icon: 'M7 6l2 2h6l2-2v10c0 6-10 6-10 0zM10 11h.1M14 11h.1M11 13.500l1 1 1-1M9 21h6' },
  ],
  whiteout: [
    { name: 'Storm flag', note: 'Shredded to half its length. It never came down.', icon: 'M6 22V3M6 4c4-2 6 2 12 0l-2 3 2 1-3 2 2 2c-4 1-7-1-11 0' },
    { name: 'Rope, 30 m', note: 'Knotted every metre. The last knot is tied around nothing.', icon: 'M12 5a7 5 0 1 0 .1 0M12 9a7 5 0 1 0 .1 0M18 16c2 2 2 4 0 5' },
    { name: 'Whistle', note: 'Three blasts means “I am here”. So does one.', icon: 'M4 9h10l6-2v4l-4 1a5 5 0 1 1-9-1H4zM11 14h.1' },
  ],
  'solar-storm': [
    { name: 'Signal mirror', note: 'Polished that morning, by the look of it.', icon: 'M12 3a7 7 0 1 0 .1 0M12 17v5M9 7l4-1M8 11l7-3' },
    { name: 'The right ski', note: 'So they made it this far, at least.', icon: 'M20 20 7 7C5 5 5 4 4 3M18 21.500 5 8.500M13.500 13.500l-2 2' },
    { name: 'Last page', note: '“Not lost. We have decided to stay for the lights.”', icon: 'M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 14h7M9 17h4' },
  ],
};
export const relicCount = Object.values(RELICS).reduce((n, r) => n + r.length, 0);
