// Match state and rules: possession, passing, pressing, shooting, stamina,
// goalkeepers, restarts, celebrations and the full-time whistle.
import { DIFFICULTY, FORMATION, GOAL, MATCH_SECONDS, PITCH, TEAMS, clamp, distance, pitchX, pitchY } from './config.js';

const SKIN = ['#f2c49b', '#c98d64', '#8c5a3c', '#6f4128', '#e8b08a', '#a96f49'];
const HAIR = ['#201713', '#4a2c17', '#101820', '#7a4b21', '#d8c49a', '#2d2d35'];

export function createMatch() {
  const players = [];
  for (const team of TEAMS) {
    FORMATION.forEach((slot, index) => {
      const fraction = team.attack === 1 ? slot.x : 1 - slot.x;
      players.push({
        id: team.id * 6 + index, team: team.id, index, role: slot.role,
        number: [1, 3, 2, 8, 10, 9][index], pace: slot.pace, skill: slot.skill,
        home: { x: pitchX(fraction), y: pitchY(slot.y) },
        x: pitchX(fraction), y: pitchY(slot.y), vx: 0, vy: 0,
        face: team.attack, stamina: 1, cooldown: 0, decide: Math.random() * 0.8,
        dive: 0, skin: SKIN[(team.id * 3 + index) % SKIN.length],
        hair: HAIR[(team.id * 2 + index * 2) % HAIR.length], stride: Math.random() * 6,
      });
    });
  }
  const state = {
    players, phase: 'title', elapsed: 0, score: [0, 0], difficulty: 1,
    ball: { x: pitchX(0.5), y: pitchY(0.5), vx: 0, vy: 0, z: 0, vz: 0, owner: 4, receiver: null, lastTouch: 0, spin: 0, trail: [] },
    controlled: 4, charge: 0, charging: false, banner: '', bannerTimer: 0,
    restartTimer: 0, goalTimer: 0, crowdHeat: 0.25, confetti: [], message: 'Press Enter to kick off',
    stats: { shots: [0, 0], possession: [0, 0], passes: [0, 0], saves: [0, 0] },
    paused: false, muted: false, time: 0, lastScorer: null,
  };
  resetKickoff(state, 0);
  return state;
}

export function resetKickoff(state, teamWithBall) {
  for (const player of state.players) {
    player.x = player.home.x; player.y = player.home.y;
    player.vx = 0; player.vy = 0; player.face = TEAMS[player.team].attack;
    player.cooldown = 0; player.dive = 0;
  }
  const taker = state.players[teamWithBall * 6 + 4];
  taker.x = pitchX(0.5) - TEAMS[teamWithBall].attack * 24;
  taker.y = pitchY(0.5);
  Object.assign(state.ball, {
    x: pitchX(0.5), y: pitchY(0.5), vx: 0, vy: 0, z: 0, vz: 0,
    owner: taker.id, receiver: null, lastTouch: teamWithBall, trail: [],
  });
  state.controlled = teamWithBall === 0 ? taker.id : 4;
  state.charge = 0; state.charging = false;
}

export function goalCenter(teamAttacking) {
  return { x: teamAttacking === 0 ? PITCH.x + PITCH.width : PITCH.x, y: pitchY(0.5) };
}

function nearest(state, point, team = null, outfieldOnly = false) {
  let best = null, bestDistance = Infinity;
  for (const player of state.players) {
    if (team !== null && player.team !== team) continue;
    if (outfieldOnly && player.role === 'GK') continue;
    const d = distance(player, point);
    if (d < bestDistance) { best = player; bestDistance = d; }
  }
  return best;
}

function moveToward(player, target, speed, dt) {
  const dx = target.x - player.x, dy = target.y - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) { player.vx *= 0.7; player.vy *= 0.7; return; }
  const desired = Math.min(speed, d * 4.2);
  player.vx += ((dx / d) * desired - player.vx) * Math.min(1, dt * 7);
  player.vy += ((dy / d) * desired - player.vy) * Math.min(1, dt * 7);
  if (Math.abs(dx) > 2) player.face = Math.sign(dx);
}

function integratePlayer(player, dt) {
  player.x = clamp(player.x + player.vx * dt, PITCH.x - 18, PITCH.x + PITCH.width + 18);
  player.y = clamp(player.y + player.vy * dt, PITCH.y - 14, PITCH.y + PITCH.height + 14);
  player.stride += Math.hypot(player.vx, player.vy) * dt * 0.055;
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.dive = Math.max(0, player.dive - dt);
  player.stamina = clamp(player.stamina + dt * 0.055, 0.18, 1);
}

export function passBall(state, passer, receiver, audio, through = false) {
  if (!receiver || receiver.id === passer.id) return false;
  const lead = through ? 0.55 : 0.28;
  const target = {
    x: receiver.x + receiver.vx * lead + TEAMS[passer.team].attack * (through ? 72 : 12),
    y: receiver.y + receiver.vy * lead,
  };
  const dx = target.x - state.ball.x, dy = target.y - state.ball.y;
  const d = Math.max(30, Math.hypot(dx, dy));
  const speed = clamp(330 + d * 1.15, 380, 760);
  state.ball.vx = (dx / d) * speed;
  state.ball.vy = (dy / d) * speed;
  state.ball.vz = d > 430 ? 150 : 0;
  state.ball.owner = null;
  state.ball.receiver = receiver.id;
  state.ball.lastTouch = passer.team;
  state.stats.passes[passer.team]++;
  audio.pass();
  return true;
}

export function shootBall(state, shooter, power, aimY, audio) {
  const goal = goalCenter(shooter.team);
  const spread = (1 - shooter.skill) * 95 * (0.45 + power);
  const targetY = clamp(aimY + (Math.random() * 2 - 1) * spread, goal.y - GOAL.mouth / 2 - 26, goal.y + GOAL.mouth / 2 + 26);
  const dx = goal.x - state.ball.x, dy = targetY - state.ball.y;
  const d = Math.max(40, Math.hypot(dx, dy));
  const speed = 620 + power * 560;
  state.ball.vx = (dx / d) * speed;
  state.ball.vy = (dy / d) * speed;
  state.ball.vz = 90 + power * 285;
  state.ball.owner = null;
  state.ball.receiver = null;
  state.ball.lastTouch = shooter.team;
  state.stats.shots[shooter.team]++;
  state.crowdHeat = Math.min(1, state.crowdHeat + 0.28);
  audio.kick(0.35 + power * 0.65);
}

function choosePass(state, passer, aim = null) {
  const attack = TEAMS[passer.team].attack;
  let best = null, bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.team !== passer.team || mate.id === passer.id || mate.role === 'GK') continue;
    const forward = (mate.x - passer.x) * attack;
    const openness = Math.min(...state.players.filter((p) => p.team !== passer.team).map((p) => distance(p, mate)));
    let score = forward * 0.9 + openness * 0.75 - distance(passer, mate) * 0.22;
    if (aim?.active) score += (mate.x - passer.x) * aim.x * 1.5 + (mate.y - passer.y) * aim.y * 1.5;
    if (aim?.point) score -= distance(mate, aim.point) * 1.8;
    if (score > bestScore) { best = mate; bestScore = score; }
  }
  return best;
}

function tackle(state, tackler, audio) {
  if (tackler.cooldown > 0 || tackler.stamina < 0.22) return;
  tackler.cooldown = 0.85;
  tackler.stamina = clamp(tackler.stamina - 0.13, 0.15, 1);
  const owner = state.ball.owner === null ? null : state.players[state.ball.owner];
  const target = owner ?? state.ball;
  const dx = target.x - tackler.x, dy = target.y - tackler.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  tackler.vx += (dx / d) * 330;
  tackler.vy += (dy / d) * 330;
  audio.tackle();
  if (owner && owner.team !== tackler.team && d < 58) {
    const success = 0.58 + tackler.skill * 0.28 - Math.hypot(owner.vx, owner.vy) / 900;
    if (Math.random() < success) {
      state.ball.owner = tackler.id;
      state.ball.receiver = null;
      state.ball.lastTouch = tackler.team;
      if (tackler.team === 0) state.controlled = tackler.id;
      showBanner(state, 'Won it back!', 0.9);
    } else {
      state.ball.owner = null;
      state.ball.vx = (dx / d) * 280 + (Math.random() * 2 - 1) * 90;
      state.ball.vy = (dy / d) * 280 + (Math.random() * 2 - 1) * 90;
      state.ball.receiver = null;
    }
  }
}

export function showBanner(state, text, seconds = 1.6) {
  state.banner = text;
  state.bannerTimer = seconds;
}

function awardRestart(state, team, kind, audio) {
  const attack = TEAMS[team].attack;
  let point;
  if (kind === 'corner') {
    point = { x: attack === 1 ? PITCH.x + PITCH.width - 12 : PITCH.x + 12, y: state.ball.y < pitchY(0.5) ? PITCH.y + 12 : PITCH.y + PITCH.height - 12 };
  } else if (kind === 'goal kick') {
    point = { x: attack === 1 ? PITCH.x + 92 : PITCH.x + PITCH.width - 92, y: pitchY(0.5) };
  } else {
    point = { x: clamp(state.ball.x, PITCH.x + 30, PITCH.x + PITCH.width - 30), y: state.ball.y < pitchY(0.5) ? PITCH.y + 18 : PITCH.y + PITCH.height - 18 };
  }
  const taker = nearest(state, point, team, kind !== 'goal kick');
  taker.x = point.x - attack * 22; taker.y = point.y; taker.vx = 0; taker.vy = 0;
  Object.assign(state.ball, { x: point.x, y: point.y, vx: 0, vy: 0, z: 0, vz: 0, owner: taker.id, receiver: null, lastTouch: team });
  if (team === 0) state.controlled = taker.id;
  state.phase = 'restart';
  state.restartTimer = 1.15;
  showBanner(state, `${TEAMS[team].name} ${kind}`, 1.15);
  audio.whistle(false);
}

function scoreGoal(state, team, audio) {
  state.score[team]++;
  state.lastScorer = team;
  state.phase = 'goal';
  state.goalTimer = 3.1;
  state.crowdHeat = 1;
  state.ball.vx *= 0.25; state.ball.vy *= 0.25;
  showBanner(state, team === 0 ? 'GOAL! NEON TIDES!' : 'GOAL — EMBER ROVERS', 3.0);
  for (let i = 0; i < 150; i++) {
    state.confetti.push({
      x: Math.random() * 1280, y: -20 - Math.random() * 260,
      vx: (Math.random() * 2 - 1) * 55, vy: 95 + Math.random() * 150,
      size: 4 + Math.random() * 7, turn: Math.random() * 6.28,
      color: ['#13c8b4', '#eaffb0', '#ff6547', '#ffd166', '#7dd7ff'][i % 5],
    });
  }
  audio.goal();
}

function updateBall(state, dt, audio) {
  const ball = state.ball;
  ball.trail.unshift({ x: ball.x, y: ball.y - ball.z * 0.55 });
  ball.trail = ball.trail.slice(0, 16);
  if (ball.owner !== null) {
    const owner = state.players[ball.owner];
    const speed = Math.hypot(owner.vx, owner.vy);
    const push = 24 + Math.min(22, speed * 0.045);
    const facing = speed > 25 ? Math.atan2(owner.vy, owner.vx) : (owner.face === 1 ? 0 : Math.PI);
    const targetX = owner.x + Math.cos(facing) * push;
    const targetY = owner.y + 13 + Math.sin(facing) * push * 0.72;
    ball.x += (targetX - ball.x) * Math.min(1, dt * 18);
    ball.y += (targetY - ball.y) * Math.min(1, dt * 18);
    ball.z = Math.max(0, ball.z - dt * 260);
    ball.spin += speed * dt * 0.05;
    state.stats.possession[owner.team] += dt;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 760 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = Math.abs(ball.vz) > 130 ? -ball.vz * 0.42 : 0;
  }
  const drag = Math.exp(-dt * (ball.z > 4 ? 0.16 : 0.72));
  ball.vx *= drag; ball.vy *= drag;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.045;

  // Posts: bright rings at each end of both goal mouths.
  for (const goalX of [PITCH.x, PITCH.x + PITCH.width]) {
    for (const postY of [pitchY(0.5) - GOAL.mouth / 2, pitchY(0.5) + GOAL.mouth / 2]) {
      const dx = ball.x - goalX, dy = ball.y - postY, d = Math.hypot(dx, dy);
      if (d > 0 && d < 15 && ball.z < 78) {
        const dot = (ball.vx * dx + ball.vy * dy) / d;
        ball.vx -= 1.72 * dot * (dx / d);
        ball.vy -= 1.72 * dot * (dy / d);
        ball.x = goalX + (dx / d) * 16;
        ball.y = postY + (dy / d) * 16;
        showBanner(state, 'Off the post!', 1.1);
        audio.post();
      }
    }
  }

  const inMouth = Math.abs(ball.y - pitchY(0.5)) < GOAL.mouth / 2 && ball.z < 82;
  if (ball.x <= PITCH.x && inMouth) return scoreGoal(state, 1, audio);
  if (ball.x >= PITCH.x + PITCH.width && inMouth) return scoreGoal(state, 0, audio);
  if (ball.y < PITCH.y - 8 || ball.y > PITCH.y + PITCH.height + 8) {
    return awardRestart(state, 1 - ball.lastTouch, 'throw-in', audio);
  }
  if (ball.x < PITCH.x - 8 || ball.x > PITCH.x + PITCH.width + 8) {
    const defendingTeam = ball.x < PITCH.x ? 0 : 1;
    if (ball.lastTouch === defendingTeam) return awardRestart(state, 1 - defendingTeam, 'corner', audio);
    return awardRestart(state, defendingTeam, 'goal kick', audio);
  }

  // First touch, blocks and goalkeeper saves.
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const player of state.players) {
    const reach = player.role === 'GK' ? 50 : 25;
    if (distance(player, ball) > reach || ball.z > (player.role === 'GK' ? 92 : 48)) continue;
    if (player.role === 'GK' && speed > 350) {
      player.dive = 0.55;
      if (speed > 520 && Math.sign(ball.vx) === -TEAMS[player.team].attack) state.stats.saves[player.team]++;
      const away = TEAMS[player.team].attack;
      ball.vx = away * (380 + Math.random() * 220);
      ball.vy = (ball.y < pitchY(0.5) ? -1 : 1) * (180 + Math.random() * 170);
      ball.vz = 190;
      ball.lastTouch = player.team;
      showBanner(state, 'What a save!', 1.15);
      audio.save();
      return;
    }
    if (speed > 560 && player.role !== 'GK') {
      ball.vx *= -0.34; ball.vy += (Math.random() * 2 - 1) * 210; ball.vz = 150;
      ball.lastTouch = player.team;
      showBanner(state, 'Blocked!', 0.8);
      audio.tackle();
      return;
    }
    ball.owner = player.id;
    ball.receiver = null;
    ball.lastTouch = player.team;
    ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
    if (player.team === 0 && player.role !== 'GK') state.controlled = player.id;
    return;
  }
}

function aiTarget(state, player) {
  const ball = state.ball;
  const attack = TEAMS[player.team].attack;
  const owner = ball.owner === null ? null : state.players[ball.owner];
  const difficulty = DIFFICULTY[state.difficulty];
  if (player.role === 'GK') {
    const goalX = player.team === 0 ? PITCH.x + 34 : PITCH.x + PITCH.width - 34;
    const advance = clamp((1 - Math.abs(ball.x - goalX) / PITCH.width) * 54, 0, 54);
    return {
      x: goalX + attack * advance,
      y: clamp(ball.y, pitchY(0.5) - GOAL.mouth / 2 + 8, pitchY(0.5) + GOAL.mouth / 2 - 8),
      speed: 285 * player.pace,
    };
  }
  if (ball.owner === null) {
    const predicted = { x: ball.x + ball.vx * 0.22, y: ball.y + ball.vy * 0.22 };
    const chasers = state.players.filter((p) => p.team === player.team && p.role !== 'GK')
      .sort((a, b) => distance(a, predicted) - distance(b, predicted));
    if (ball.receiver === player.id || chasers.indexOf(player) < 2) {
      return { ...predicted, speed: 255 * player.pace * (player.team === 1 ? difficulty.aiPace : 1) };
    }
  }
  if (owner?.team === player.team) {
    const progress = clamp(((ball.x - PITCH.x) / PITCH.width - 0.5) * attack, -0.5, 0.5);
    const run = player.role === 'ST' || player.role === 'AM' ? 118 : 48;
    return {
      x: clamp(player.home.x + attack * (progress * 330 + run), PITCH.x + 45, PITCH.x + PITCH.width - 45),
      y: clamp(player.home.y + (ball.y - pitchY(0.5)) * 0.22, PITCH.y + 42, PITCH.y + PITCH.height - 42),
      speed: 218 * player.pace,
    };
  }
  const pressers = state.players.filter((p) => p.team === player.team && p.role !== 'GK')
    .sort((a, b) => distance(a, ball) - distance(b, ball));
  const pressCount = player.team === 1 ? Math.round(2 * difficulty.press) : 2;
  if (pressers.indexOf(player) < pressCount && owner) {
    return { x: owner.x, y: owner.y + 8, speed: 252 * player.pace * (player.team === 1 ? difficulty.aiPace : 1) };
  }
  const drop = clamp(((ball.x - PITCH.x) / PITCH.width - 0.5) * attack, -0.5, 0.5);
  return {
    x: clamp(player.home.x + attack * drop * 260, PITCH.x + 42, PITCH.x + PITCH.width - 42),
    y: clamp(player.home.y + (ball.y - pitchY(0.5)) * 0.34, PITCH.y + 40, PITCH.y + PITCH.height - 40),
    speed: 205 * player.pace,
  };
}

function aiWithBall(state, player, dt, audio) {
  const goal = goalCenter(player.team);
  const attack = TEAMS[player.team].attack;
  const nearestOpponent = nearest(state, player, 1 - player.team, true);
  const pressure = distance(player, nearestOpponent);
  let target = { x: goal.x, y: goal.y + Math.sin(state.time * 0.8 + player.id) * 105 };
  if (pressure < 150) {
    target.y += player.y < nearestOpponent.y ? -120 : 120;
  }
  const sprinting = pressure > 105 && player.stamina > 0.35;
  if (sprinting) player.stamina = clamp(player.stamina - dt * 0.11, 0.15, 1);
  moveToward(player, target, (sprinting ? 278 : 226) * player.pace * (player.team === 1 ? DIFFICULTY[state.difficulty].aiPace : 1), dt);
  player.decide -= dt;
  if (player.decide > 0) return;
  player.decide = 0.55 + Math.random() * 0.85;
  const goalDistance = Math.abs(goal.x - player.x);
  const central = Math.abs(player.y - goal.y) < 215;
  const shootChance = (player.team === 1 ? DIFFICULTY[state.difficulty].shot : 1) * (goalDistance < 230 ? 0.52 : goalDistance < 360 ? 0.17 : 0.02);
  if (central && Math.random() < shootChance) {
    const corner = goal.y + (player.y < goal.y ? 1 : -1) * (GOAL.mouth / 2 - 18);
    shootBall(state, player, 0.48 + Math.random() * 0.42, corner, audio);
  } else if (pressure < 128 || Math.random() < 0.3) {
    const receiver = choosePass(state, player);
    if (receiver) passBall(state, player, receiver, audio, Math.random() < 0.22);
  }
  void attack;
}

function controlledPlayer(state, input, dt, audio) {
  const player = state.players[state.controlled];
  const axis = input.axis();
  const owner = state.ball.owner === null ? null : state.players[state.ball.owner];
  const sprint = (input.held('ShiftLeft') || input.held('ShiftRight')) && player.stamina > 0.2;
  if (sprint && axis.active) player.stamina = clamp(player.stamina - dt * 0.19, 0.15, 1);
  const speed = (sprint ? 330 : 252) * player.pace * (0.74 + player.stamina * 0.26);
  if (axis.active) {
    player.vx += (axis.x * speed - player.vx) * Math.min(1, dt * 9);
    player.vy += (axis.y * speed - player.vy) * Math.min(1, dt * 9);
    if (Math.abs(axis.x) > 0.15) player.face = Math.sign(axis.x);
  } else {
    player.vx *= Math.exp(-dt * 7);
    player.vy *= Math.exp(-dt * 7);
  }
  if (input.take('KeyE') && player.stamina > 0.28 && axis.active) {
    player.vx += axis.x * 285; player.vy += axis.y * 285;
    player.stamina -= 0.16;
    showBanner(state, 'Harbor step!', 0.65);
  }
  if (owner?.id === player.id) {
    if (input.take('KeyJ')) passBall(state, player, choosePass(state, player, axis), audio, false);
    if (input.take('KeyU')) passBall(state, player, choosePass(state, player, axis), audio, true);
    if (input.take('Mouse')) passBall(state, player, choosePass(state, player, { point: input.mouse }), audio, false);
    if (input.held('KeyK')) {
      state.charging = true;
      state.charge = clamp(state.charge + dt * 1.45, 0, 1);
      player.vx *= 0.94; player.vy *= 0.94;
    } else if (state.charging) {
      const aimY = axis.active ? pitchY(0.5) + axis.y * 72 : input.mouse.y;
      shootBall(state, player, 0.28 + state.charge * 0.72, aimY, audio);
      state.charging = false; state.charge = 0;
    }
  } else {
    state.charging = false; state.charge = 0;
    if (input.take('KeyJ')) tackle(state, player, audio);
    if (input.take('Space') || input.take('KeyQ')) {
      if (owner && owner.team === 1 && distance(player, owner) < 96) tackle(state, player, audio);
      else {
        const next = nearest(state, state.ball, 0, true);
        if (next) state.controlled = next.id;
      }
    }
  }
}

export function updateMatch(state, input, audio, dt) {
  state.time += dt;
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  state.crowdHeat = clamp(state.crowdHeat - dt * 0.08, 0.18, 1);
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt; piece.y += piece.vy * dt; piece.turn += dt * 5;
  }
  state.confetti = state.confetti.filter((piece) => piece.y < 840);
  if (state.phase === 'goal') {
    for (const player of state.players) {
      const celebrating = player.team === state.lastScorer;
      player.vx = celebrating ? Math.sin(state.time * 7 + player.id) * 45 : 0;
      player.vy = celebrating ? -Math.abs(Math.sin(state.time * 6 + player.id)) * 55 : 0;
      integratePlayer(player, dt);
    }
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      if (state.elapsed >= MATCH_SECONDS) finishMatch(state, audio);
      else { resetKickoff(state, 1 - state.lastScorer); state.phase = 'play'; audio.whistle(false); }
    }
    return;
  }
  if (state.phase !== 'play' && state.phase !== 'restart') return;
  state.elapsed += dt;
  if (state.phase === 'restart') {
    state.restartTimer -= dt;
    if (state.restartTimer <= 0) state.phase = 'play';
  }
  const owner = state.ball.owner === null ? null : state.players[state.ball.owner];
  for (const player of state.players) {
    if (player.id === state.controlled && player.team === 0) continue;
    if (owner?.id === player.id) aiWithBall(state, player, dt, audio);
    else {
      const target = aiTarget(state, player);
      moveToward(player, target, target.speed * (0.76 + player.stamina * 0.24), dt);
      if (owner && owner.team !== player.team && distance(player, owner) < 48 && Math.random() < dt * 1.5) {
        tackle(state, player, audio);
      }
    }
  }
  controlledPlayer(state, input, dt, audio);
  for (const player of state.players) integratePlayer(player, dt);
  updateBall(state, dt, audio);
  if (state.elapsed >= MATCH_SECONDS && state.phase === 'play') finishMatch(state, audio);
}

export function finishMatch(state, audio) {
  state.phase = 'fulltime';
  state.elapsed = MATCH_SECONDS;
  const result = state.score[0] > state.score[1] ? 'Neon Tides lift the Harborlight Cup!'
    : state.score[1] > state.score[0] ? 'Ember Rovers take the Harborlight Cup'
      : 'Honours even at Harborlight';
  showBanner(state, 'FULL TIME', 8);
  state.message = result;
  audio.whistle(true);
  audio.crowd(0.7);
}

export function poseForScreenshot(state, shot) {
  state.phase = 'play';
  state.elapsed = shot === 'fulltime' ? MATCH_SECONDS : shot === 'goal' ? 112 : shot === 'attack' ? 68 : 18;
  state.score = shot === 'match' ? [1, 1] : shot === 'attack' ? [2, 1] : [3, 2];
  const spots = [
    [0.06, 0.50], [0.24, 0.22], [0.27, 0.78], [0.42, 0.36], [0.58, 0.58], [0.76, 0.42],
    [0.94, 0.50], [0.74, 0.20], [0.78, 0.80], [0.63, 0.34], [0.55, 0.70], [0.36, 0.52],
  ];
  state.players.forEach((player, index) => {
    player.x = pitchX(spots[index][0]); player.y = pitchY(spots[index][1]);
    player.vx = (index % 3 - 1) * 55; player.vy = (index % 2 ? -34 : 38);
    player.face = player.team === 0 ? 1 : -1;
    player.stamina = 0.62 + (index % 4) * 0.09;
  });
  state.controlled = 4;
  state.stats = shot === 'match'
    ? { shots: [3, 2], possession: [54, 46], passes: [24, 19], saves: [1, 1] }
    : { shots: [9, 7], possession: [54, 46], passes: [86, 74], saves: [3, 4] };
  if (shot === 'attack') {
    state.players[5].x = pitchX(0.83); state.players[5].y = pitchY(0.46);
    Object.assign(state.ball, { x: pitchX(0.69), y: pitchY(0.50), z: 34, owner: null, receiver: 5, lastTouch: 0 });
    state.ball.trail = Array.from({ length: 14 }, (_, i) => ({ x: pitchX(0.69) - i * 17, y: pitchY(0.50) + i * 4 - i * i * 0.35 }));
    showBanner(state, 'Through ball — striker away!', 4);
  } else if (shot === 'goal') {
    state.phase = 'goal'; state.lastScorer = 0; state.goalTimer = 9;
    Object.assign(state.ball, { x: pitchX(0.995), y: pitchY(0.43), z: 28, owner: null, receiver: null, lastTouch: 0 });
    state.ball.trail = Array.from({ length: 14 }, (_, i) => ({ x: pitchX(0.995) - i * 20, y: pitchY(0.43) + i * 3 }));
    showBanner(state, 'GOAL! NEON TIDES!', 9);
    state.crowdHeat = 1;
    for (let i = 0; i < 130; i++) state.confetti.push({
      x: (i * 97) % 1280, y: (i * 53) % 620, vx: 0, vy: 20, size: 5 + (i % 5),
      turn: i, color: ['#13c8b4', '#eaffb0', '#ff6547', '#ffd166', '#7dd7ff'][i % 5],
    });
  } else if (shot === 'fulltime') {
    state.phase = 'fulltime';
    Object.assign(state.ball, { x: pitchX(0.5), y: pitchY(0.5), z: 0, owner: null, receiver: null, lastTouch: 0 });
    state.message = 'Neon Tides lift the Harborlight Cup!';
    showBanner(state, 'FULL TIME', 9);
  } else {
    Object.assign(state.ball, { x: pitchX(0.60), y: pitchY(0.57), z: 0, owner: 4, receiver: null, lastTouch: 0 });
    showBanner(state, 'Harborlight Cup Final', 4);
  }
}
