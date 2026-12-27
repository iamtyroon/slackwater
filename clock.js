// Everything the town knows about time. Pure functions: a Date in, facts out.
export const HOUR = 3600e3;
const TIDE = 12.4206 * HOUR;
const MOON = 29.530588853 * 24 * HOUR;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

export const hourOf = d => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;

export function random(seed) {
  let x = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32;
}

// level: -1 low to 1 high. flow: -1 going out to 1 coming in. slack: the pause between.
export function tide(d) {
  const a = ((d - NEW_MOON) / TIDE) * 2 * Math.PI;
  const flow = -Math.sin(a);
  return { level: Math.cos(a), flow, slack: Math.abs(flow) < 0.12 };
}

// 0 new, 0.5 full.
export const moonPhase = d => ((((d - NEW_MOON) / MOON) % 1) + 1) % 1;

export function moonName(p) {
  const names = ['new moon', 'waxing crescent', 'half moon, waxing', 'waxing moon, nearly full',
    'full moon', 'waning moon', 'half moon, waning', 'waning crescent'];
  return names[Math.round(p * 8) % 8];
}

export function weather(d) {
  const r = random(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate());
  return r < 0.17 ? 'rain' : r < 0.29 ? 'fog' : r < 0.55 ? 'cloud' : 'clear';
}

// How far along a journey is, 0 to 1, clamped.
export const along = (h, from, to) => Math.min(1, Math.max(0, (h - from) / (to - from)));

// The All the Screens leaves at half past five and is home before six in the evening.
export function boat(h) {
  if (h < 5.5 || h >= 17.9) return { state: 'home', away: 0 };
  if (h < 5.9) return { state: 'leaving', away: along(h, 5.5, 5.9) };
  if (h < 17.5) return { state: 'away', away: 1 };
  return { state: 'returning', away: 1 - along(h, 17.5, 17.9) };
}

// The baker: 0 is her door, 1 is the end of the jetty, null is indoors.
export function baker(h) {
  if (h >= 3.6 && h < 3.9) return 0;
  if (h >= 9 && h < 9.4) return 0;
  if (h >= 17.2 && h < 18.4) return along(h, 17.2, 17.5) - along(h, 18.1, 18.4);
  return null;
}
export const ovenLit = h => h >= 3 && h < 13;

// The cat has places, not a route. Nobody has seen him travel between them, except when he follows her.
export function cat(h, sky) {
  if (sky === 'rain') return 'window';
  if (h >= 3 && h < 8.5) return 'chimney';
  if (h >= 8.5 && h < 12) return 'step';
  if (h >= 12 && h < 17.2) return 'hill';
  if (h >= 17.2 && h < 18.1) return 'following';
  if (h >= 18.1 && h < 18.4) return 'following home';
  return 'jetty';
}

export function sentence(d) {
  const h = hourOf(d), t = tide(d), b = boat(h), k = baker(h);
  const part = h < 4 ? 'at night' : h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : h < 21 ? 'in the evening' : 'at night';
  const clock = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
  const sky = { rain: 'Raining', fog: 'Fog', cloud: 'Cloudy', clear: 'Clear' }[weather(d)];
  const dark = h < 6 || h >= 18.7;
  return [
    `${clock} ${part}.`,
    dark ? `${sky}, ${moonName(moonPhase(d))}.` : `${sky}.`,
    t.slack ? 'Slack water: for a few minutes nothing is going anywhere.' : t.flow > 0 ? 'The tide is coming in.' : 'The tide is going out.',
    { home: 'The boat is home.', leaving: 'The boat is just leaving.', away: 'The boat is out, back before six.', returning: 'The boat is coming in.' }[b.state],
    k > 0 ? `The baker has gone down to the jetty. ${cat(h, weather(d)) === 'window' ? 'Pip the cat has stayed in.' : 'So has Pip, the cat.'}` : k === 0 ? 'The baker is at her door.' : ovenLit(h) && h < 6 ? 'The baker is already up.' : '',
  ].filter(Boolean).join(' ');
}
