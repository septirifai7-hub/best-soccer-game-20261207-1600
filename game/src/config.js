// Harborlight Cup tuning: pitch geometry, kits, formations and match pace.
export const VIEW = { width: 1280, height: 800 };
export const PITCH = { x: 74, y: 118, width: 1132, height: 604 };
export const GOAL = { mouth: 132, depth: 34 };
export const MATCH_SECONDS = 150;
export const TEAMS = [
  {
    id: 0, short: 'TID', name: 'Neon Tides', attack: 1,
    shirt: '#13c8b4', shirtDark: '#078a7d', shorts: '#f4fbff', socks: '#0b3552', trim: '#eaffb0',
  },
  {
    id: 1, short: 'EMB', name: 'Ember Rovers', attack: -1,
    shirt: '#ff6547', shirtDark: '#c93a26', shorts: '#172a4a', socks: '#ffd166', trim: '#fff3d6',
  },
];
// Six-a-side shape: goalkeeper, two defenders, two midfielders, one striker.
export const FORMATION = [
  { role: 'GK', x: 0.035, y: 0.50, pace: 0.82, skill: 0.94 },
  { role: 'LB', x: 0.20, y: 0.24, pace: 0.94, skill: 0.84 },
  { role: 'RB', x: 0.20, y: 0.76, pace: 0.96, skill: 0.85 },
  { role: 'CM', x: 0.38, y: 0.38, pace: 0.98, skill: 0.92 },
  { role: 'AM', x: 0.46, y: 0.62, pace: 1.02, skill: 0.95 },
  { role: 'ST', x: 0.60, y: 0.50, pace: 1.06, skill: 0.97 },
];
export const DIFFICULTY = [
  { label: 'Sunday League', aiPace: 0.88, press: 0.72, shot: 0.78 },
  { label: 'Harbor Pro', aiPace: 1.05, press: 1.1, shot: 1.08 },
  { label: 'Cup Final', aiPace: 1.15, press: 1.32, shot: 1.22 },
];
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const pitchX = (fraction) => PITCH.x + fraction * PITCH.width;
export const pitchY = (fraction) => PITCH.y + fraction * PITCH.height;
export function formatClock(elapsed) {
  const gameMinutes = Math.min(90, (elapsed / MATCH_SECONDS) * 90);
  const minute = Math.floor(gameMinutes);
  const second = Math.floor((gameMinutes - minute) * 60);
  return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}
