// What stands in Slackwater. To add something, add it here and write it in the logbook.
//
// The town is 140 columns wide and 38 rows tall. Water is around row 30, the quay is row 27,
// so a building on the quay has its last row at 26. The hill climbs from column 104 to 139.
// In art: a space is see-through, a backtick is solid but blank, # is a window.
export const COLS = 140, ROWS = 38, QUAY = 27, WATER = 30;
export const JETTY = { from: 60, to: 80 };

export const hillTop = x => x < 100 ? QUAY : Math.round(QUAY - 12 * Math.sin(Math.min(1, (x - 100) / 38) * Math.PI / 2) ** 1.5);
export const rockTop = x => Math.round(26 + ((x - 26.5) / 8.5) ** 4 * 2.2);

import { ovenLit } from './clock.js';

export const things = [
  {
    id: 'lighthouse', name: 'The lighthouse', x: 21, y: 12,
    note: 'There is one. There will only ever be one. See the bylaws.',
    ink: '#5b5a66', fill: '#f3ead9', inks: { '%': '#c8453c', O: '#e0a02c' }, fills: { '%': '#d8604f' },
    lit: h => h >= 18.2 || h < 6.4,
    art: [
      '    _|_    ',
      '   /___\\   ',
      '   |`O`|   ',
      '  =======  ',
      '   |```|   ',
      '   |%%%|   ',
      '   |%%%|   ',
      '  |`````|  ',
      '  |``#``|  ',
      '  |%%%%%|  ',
      '  |%%%%%|  ',
      ' |```````| ',
      ' |```_```| ',
      ' |``|`|``| ',
    ],
  },
  {
    id: 'bakery', name: 'The bakery', x: 86, y: 19,
    note: 'Oven on at three. Nobody in this town is awake to buy bread at three. She knows.',
    ink: '#6d4a3a', fill: '#f2d9b0', inks: { '^': '#8e3f35' }, fills: { '^': '#bd6350', '#': '#7d9ba3' },
    lit: ovenLit,
    art: [
      '            _    ',
      '   ________|`|_  ',
      '  /^^^^^^^^^^^^\\ ',
      ' /^^^^^^^^^^^^^^\\',
      ' |``bread```````|',
      ' |`###``###`.-.`|',
      ' |`###``###`|`|`|',
      ' |``````````|`|`|',
    ],
  },
];

export const boatNote = 'The All the Screens. Named after a dream somebody had, all of it, in one night.';
export const bakerNote = 'The baker. Every evening she walks down to meet the boat. Nobody has asked.';
export const catNote = 'Pip, the cat. He turned up on a Sunday and had a name by bedtime. He acts as if he always did.';

// Where the cat's feet are, tail end first. When he follows the baker he keeps a few steps behind.
export const catSpots = {
  window: { x: 89, y: 25 },
  chimney: { x: 94, y: 19 },
  step: { x: 82, y: 26 },
  hill: { x: 114, y: hillTop(115) - 1, asleep: true },
  jetty: { x: JETTY.from + 1, y: QUAY - 1, west: true },
};

export const boatArt = [
  '       |\\       ',
  '       |`\\      ',
  '    ___|__\\     ',
  '  __|`o`o`|____ ',
  '  \\___________/ ',
];
export const traderArt = [
  '         _||_          ',
  '   |    |ooo|     |    ',
  '  _|____|___|_____|__  ',
  '  \\`````````````````/  ',
  '   \\_______________/   ',
];
