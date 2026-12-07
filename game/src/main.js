// Harborlight Cup entry point: game loop, screens and screenshot poses.
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createMatch, poseForScreenshot, resetKickoff, updateMatch } from './match.js';
import { drawMatch } from './render.js';

const canvas = document.querySelector('#pitch');
const status = document.querySelector('#status');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const state = createMatch();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) poseForScreenshot(state, shot);

function startMatch() {
  const difficulty = state.difficulty;
  Object.assign(state, createMatch());
  state.difficulty = difficulty;
  state.phase = 'play';
  state.message = 'Kick off';
  resetKickoff(state, 0);
  audio.unlock();
  audio.whistle(false);
  status.textContent = 'Harborlight Cup final kicked off. Neon Tides attack right.';
}

function handleScreens() {
  if (input.take('KeyM')) {
    state.muted = audio.toggleMute();
    status.textContent = state.muted ? 'Sound muted' : 'Sound on';
  }
  if (state.phase === 'title') {
    if (input.take('Digit1')) state.difficulty = 0;
    if (input.take('Digit2')) state.difficulty = 1;
    if (input.take('Digit3')) state.difficulty = 2;
    if (input.take('Enter') || input.take('Mouse')) startMatch();
    return;
  }
  if (input.take('KeyP') || input.take('Escape')) state.paused = !state.paused;
  if ((state.phase === 'fulltime' && (input.take('KeyR') || input.take('Enter') || input.take('Mouse')))
    || input.take('KeyR')) startMatch();
}

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - previous) / 1000));
  previous = now;
  if (!shot) {
    handleScreens();
    if (!state.paused) updateMatch(state, input, audio, dt);
  } else {
    state.time += dt;
    for (const piece of state.confetti) {
      piece.y += piece.vy * dt;
      piece.turn += dt * 4;
      if (piece.y > 820) piece.y = -10;
    }
  }
  drawMatch(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}
drawMatch(ctx, state);
requestAnimationFrame(frame);
