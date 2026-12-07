// Stadium renderer: floodlit pitch, crowd, kits, ball flight and broadcast HUD.
import { DIFFICULTY, GOAL, PITCH, TEAMS, VIEW, clamp, formatClock, pitchX, pitchY } from './config.js';

function rounded(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}
function seeded(index) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function drawCrowd(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#102a44');
  gradient.addColorStop(0.55, '#0a1d31');
  gradient.addColorStop(1, '#07131f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 1500; i++) {
    const top = i < 900;
    const x = seeded(i * 3 + 1) * VIEW.width;
    const y = top ? 48 + seeded(i * 3 + 2) * 58 : 730 + seeded(i * 3 + 2) * 58;
    const bounce = Math.sin(state.time * (3 + state.crowdHeat * 7) + i) * state.crowdHeat * 2.2;
    ctx.fillStyle = ['#ffd9a8', '#9fd8ff', '#ff9d8a', '#d9f7c4', '#f4f0ff'][i % 5];
    ctx.globalAlpha = 0.42 + seeded(i) * 0.5;
    ctx.beginPath(); ctx.arc(x, y + bounce, 2.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(4,18,30,.88)';
  ctx.fillRect(0, 38, VIEW.width, 30);
  ctx.fillRect(0, 722, VIEW.width, 30);
  ctx.font = '800 17px Arial';
  ctx.textAlign = 'center';
  const boards = ['HARBORLIGHT CUP', 'NEON TIDES', 'EMBER ROVERS', 'PASS • PRESS • SHOOT', 'TIDEWATER STADIUM'];
  boards.forEach((text, i) => {
    ctx.fillStyle = i % 2 ? '#ffd166' : '#8ff5e4';
    ctx.fillText(text, 150 + i * 245, 59);
    ctx.fillStyle = i % 2 ? '#8ff5e4' : '#ffd166';
    ctx.fillText(boards[(i + 2) % boards.length], 150 + i * 245, 743);
  });
  for (const x of [70, 1210]) {
    const glow = ctx.createRadialGradient(x, 26, 2, x, 26, 150);
    glow.addColorStop(0, 'rgba(255,255,220,.75)');
    glow.addColorStop(1, 'rgba(255,255,220,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 160, 0, 320, 190);
    ctx.fillStyle = '#fff8cf';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) ctx.fillRect(x - 24 + c * 13, 12 + r * 12, 8, 8);
  }
}

function drawPitch(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#177a43';
  ctx.fillRect(PITCH.x - 24, PITCH.y - 24, PITCH.width + 48, PITCH.height + 48);
  ctx.restore();
  const stripeWidth = PITCH.width / 14;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#1d8a4c' : '#15713e';
    ctx.fillRect(PITCH.x + i * stripeWidth, PITCH.y, stripeWidth + 1, PITCH.height);
  }
  const sheen = ctx.createLinearGradient(PITCH.x, PITCH.y, PITCH.x + PITCH.width, PITCH.y + PITCH.height);
  sheen.addColorStop(0, 'rgba(255,255,255,.10)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,40,20,.14)');
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.strokeStyle = 'rgba(255,255,255,.94)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.beginPath(); ctx.moveTo(pitchX(0.5), PITCH.y); ctx.lineTo(pitchX(0.5), PITCH.y + PITCH.height); ctx.stroke();
  ctx.beginPath(); ctx.arc(pitchX(0.5), pitchY(0.5), 82, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(pitchX(0.5), pitchY(0.5), 5, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const edge = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(edge, edge + dir * 168), pitchY(0.5) - 168, 168, 336);
    ctx.strokeRect(Math.min(edge, edge + dir * 66), pitchY(0.5) - 82, 66, 164);
    ctx.beginPath(); ctx.arc(edge + dir * 118, pitchY(0.5), 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(edge + dir * 118, pitchY(0.5), 62, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    drawGoal(ctx, edge, dir);
  }
  for (const [x, y] of [[PITCH.x, PITCH.y], [PITCH.x + PITCH.width, PITCH.y], [PITCH.x, PITCH.y + PITCH.height], [PITCH.x + PITCH.width, PITCH.y + PITCH.height]]) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 24); ctx.stroke();
    ctx.fillStyle = '#ff6547';
    ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x + 17, y - 18); ctx.lineTo(x, y - 11); ctx.closePath(); ctx.fill();
  }
}

function drawGoal(ctx, edge, dir) {
  const top = pitchY(0.5) - GOAL.mouth / 2;
  const back = edge - dir * GOAL.depth;
  ctx.fillStyle = 'rgba(235,248,255,.20)';
  ctx.fillRect(Math.min(edge, back), top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(255,255,255,.42)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(edge - dir * i * 7, top); ctx.lineTo(edge - dir * i * 7, top + GOAL.mouth); ctx.stroke();
  }
  for (let i = 1; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(Math.min(edge, back), top + i * GOAL.mouth / 9); ctx.lineTo(Math.max(edge, back), top + i * GOAL.mouth / 9); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(edge, top); ctx.lineTo(edge, top + GOAL.mouth); ctx.stroke();
  ctx.fillStyle = '#fff';
  for (const y of [top, top + GOAL.mouth]) { ctx.beginPath(); ctx.arc(edge, y, 6, 0, Math.PI * 2); ctx.fill(); }
}

function drawPlayer(ctx, state, player) {
  const team = TEAMS[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const stride = Math.sin(player.stride) * clamp(speed / 18, 0, 11);
  const bob = Math.abs(Math.sin(player.stride)) * clamp(speed / 90, 0, 2.4);
  const diveOffset = player.dive > 0 ? (player.y < pitchY(0.5) ? -18 : 18) : 0;
  ctx.save();
  ctx.translate(player.x, player.y + diveOffset * 0.35);
  ctx.fillStyle = 'rgba(0,0,0,.30)';
  ctx.beginPath(); ctx.ellipse(3, 22, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (player.id === state.controlled && player.team === 0) {
    ctx.strokeStyle = '#eaffb0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 21, 24 + Math.sin(state.time * 6) * 2, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#eaffb0';
    ctx.beginPath(); ctx.moveTo(-7, -43); ctx.lineTo(7, -43); ctx.lineTo(0, -34); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = player.skin; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, 7 - bob); ctx.lineTo(-7 + stride, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 7 - bob); ctx.lineTo(8 - stride, 20); ctx.stroke();
  ctx.strokeStyle = team.socks; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-7 + stride * 0.72, 15); ctx.lineTo(-7 + stride, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8 - stride * 0.72, 15); ctx.lineTo(8 - stride, 20); ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.fillRect(-12 + stride, 19, 11, 5);
  ctx.fillRect(3 - stride, 19, 11, 5);
  ctx.fillStyle = team.shorts;
  rounded(ctx, -12, -1 - bob, 24, 13, 4); ctx.fill();
  const shirt = ctx.createLinearGradient(-14, -24, 14, 4);
  shirt.addColorStop(0, team.shirt); shirt.addColorStop(1, team.shirtDark);
  ctx.fillStyle = player.role === 'GK' ? '#ffd166' : shirt;
  rounded(ctx, -14, -24 - bob, 28, 27, 8); ctx.fill();
  ctx.fillStyle = team.trim;
  ctx.fillRect(-14, -7 - bob, 28, 4);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 13px Arial'; ctx.textAlign = 'center';
  ctx.fillText(String(player.number), 0, -10 - bob);
  ctx.strokeStyle = player.skin; ctx.lineWidth = 5;
  const armSwing = clamp(speed / 28, 0, 8);
  ctx.beginPath(); ctx.moveTo(-13, -19 - bob); ctx.lineTo(-19, -5 + stride * 0.35); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -19 - bob); ctx.lineTo(19, -5 - stride * 0.35); ctx.stroke();
  void armSwing;
  ctx.fillStyle = player.skin;
  ctx.beginPath(); ctx.arc(0, -33 - bob, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = player.hair;
  ctx.beginPath(); ctx.arc(0, -36 - bob, 9.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-9.5, -37 - bob, 19, 4);
  ctx.restore();
}

function drawBall(ctx, state) {
  const ball = state.ball;
  ball.trail.forEach((point, index) => {
    ctx.globalAlpha = Math.max(0, 0.24 - index * 0.014);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(point.x, point.y, Math.max(2, 8 - index * 0.4), 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0,0,0,.34)';
  ctx.beginPath(); ctx.ellipse(ball.x + 4, ball.y + 10, 12 + ball.z * 0.035, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  const y = ball.y - ball.z * 0.55;
  const radius = 10 + ball.z * 0.018;
  const gradient = ctx.createRadialGradient(ball.x - 4, y - 5, 2, ball.x, y, radius + 3);
  gradient.addColorStop(0, '#ffffff'); gradient.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.arc(ball.x, y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#172a4a';
  for (let i = 0; i < 5; i++) {
    const angle = ball.spin + i * Math.PI * 2 / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(angle) * radius * 0.58, y + Math.sin(angle) * radius * 0.58, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(ball.x, y, radius * 0.3, 0, Math.PI * 2); ctx.fill();
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 12;
  rounded(ctx, 28, 76, 438, 58, 14);
  ctx.fillStyle = 'rgba(5,24,40,.92)'; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = TEAMS[0].shirt; ctx.fillRect(28, 76, 10, 58);
  ctx.fillStyle = TEAMS[1].shirt; ctx.fillRect(456, 76, 10, 58);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 25px Arial';
  ctx.fillText(`${TEAMS[0].short}  ${state.score[0]} — ${state.score[1]}  ${TEAMS[1].short}`, 54, 104);
  ctx.font = '700 15px Arial'; ctx.fillStyle = '#bfe9ff';
  const possessionTotal = Math.max(1, state.stats.possession[0] + state.stats.possession[1]);
  const possession = Math.round(state.stats.possession[0] / possessionTotal * 100);
  ctx.fillText(`${formatClock(state.elapsed)}   •   ${DIFFICULTY[state.difficulty].label}   •   Possession ${possession}%   •   Shots ${state.stats.shots[0]}–${state.stats.shots[1]}`, 54, 126);
  rounded(ctx, 1012, 76, 240, 58, 14);
  ctx.fillStyle = 'rgba(5,24,40,.88)'; ctx.fill();
  ctx.fillStyle = '#eaffb0'; ctx.font = '900 17px Arial'; ctx.textAlign = 'center';
  ctx.fillText('HARBORLIGHT CUP', 1132, 101);
  ctx.fillStyle = '#bfe9ff'; ctx.font = '700 13px Arial';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : state.paused ? 'PAUSED' : 'LIVE FINAL', 1132, 123);
  // Bottom broadcast strip: controls, stamina and shot power.
  rounded(ctx, 250, 752, 780, 38, 12);
  ctx.fillStyle = 'rgba(5,24,40,.90)'; ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '700 15px Arial';
  ctx.fillText('WASD move  •  J pass  •  U through  •  hold K shoot  •  Shift sprint  •  Space switch/tackle  •  E feint', 640, 776);
  const controlled = state.players[state.controlled];
  ctx.textAlign = 'left'; ctx.font = '800 12px Arial'; ctx.fillStyle = '#d9f7c4';
  ctx.fillText('STAMINA', 42, 764);
  rounded(ctx, 42, 770, 150, 10, 5); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill();
  rounded(ctx, 42, 770, 150 * controlled.stamina, 10, 5); ctx.fillStyle = controlled.stamina > 0.35 ? '#52e6a8' : '#ffb020'; ctx.fill();
  if (state.charging) {
    ctx.fillStyle = '#ffe7a8'; ctx.fillText('SHOT POWER', 1068, 764);
    rounded(ctx, 1068, 770, 150, 10, 5); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill();
    rounded(ctx, 1068, 770, 150 * state.charge, 10, 5); ctx.fillStyle = state.charge > 0.82 ? '#ff6547' : '#ffd166'; ctx.fill();
  }
  ctx.restore();
}

function drawBanner(ctx, state) {
  if (state.bannerTimer <= 0 || !state.banner || state.phase === 'fulltime' || state.phase === 'title') return;
  const alpha = clamp(state.bannerTimer, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = state.banner.startsWith('GOAL') || state.banner === 'FULL TIME' ? '900 64px Arial' : '900 34px Arial';
  ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(4,25,42,.88)';
  ctx.strokeText(state.banner, 640, 218);
  ctx.fillStyle = state.banner.startsWith('GOAL') ? '#eaffb0' : '#ffffff';
  ctx.fillText(state.banner, 640, 218);
  ctx.restore();
}

function drawOverlay(ctx, state) {
  if (state.phase !== 'title' && state.phase !== 'fulltime' && !state.paused) return;
  ctx.fillStyle = 'rgba(3,17,30,.58)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  rounded(ctx, 330, 238, 620, 330, 26);
  ctx.fillStyle = 'rgba(6,31,52,.96)'; ctx.fill();
  ctx.strokeStyle = '#13c8b4'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaffb0'; ctx.font = '900 48px Arial';
  ctx.fillText(state.paused ? 'PAUSED' : state.phase === 'fulltime' ? 'FULL TIME' : 'HARBORLIGHT CUP', 640, 312);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 27px Arial';
  ctx.fillText(state.phase === 'fulltime' ? `${TEAMS[0].name} ${state.score[0]} — ${state.score[1]} ${TEAMS[1].name}` : 'Neon Tides vs Ember Rovers', 640, 360);
  ctx.font = '600 19px Arial'; ctx.fillStyle = '#c7e9ff';
  const lines = state.phase === 'fulltime'
    ? [state.message, `Shots ${state.stats.shots[0]}–${state.stats.shots[1]} • Passes ${state.stats.passes[0]}–${state.stats.passes[1]} • Saves ${state.stats.saves[0]}–${state.stats.saves[1]}`, 'Press R or Enter for a rematch']
    : ['Shape the move: pass, press, feint and pick your corner.', 'WASD / arrows move • J pass • U through ball • hold K to shoot', 'Shift sprint • Space switch or tackle • E harbor step', `Difficulty: ${DIFFICULTY[state.difficulty].label}  (press 1, 2 or 3)`, 'Press Enter or click to kick off'];
  lines.forEach((line, i) => ctx.fillText(line, 640, 408 + i * 34));
}

export function drawMatch(ctx, state) {
  drawCrowd(ctx, state);
  drawPitch(ctx);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, state, player);
  drawBall(ctx, state);
  for (const piece of state.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.turn);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  drawHud(ctx, state);
  drawBanner(ctx, state);
  drawOverlay(ctx, state);
}
