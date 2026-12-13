// Salt & Cinder — entry point. Wires the world, renderer, input and audio
// onto one canvas, letterboxed to the 1280x720 stage at any window size.
import { H, W } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9) + 1;
const world = createWorld(createRandom(seed));
const audio = createAudio();

const shot = params.get('shot');
if (shot) stageShot(shot, world);

let scale = 1, offsetX = 0, offsetY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  offsetX = (canvas.width - W * scale) / 2;
  offsetY = (canvas.height - H * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = (clientX - rect.left) * (canvas.width / rect.width);
  const py = (clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}
attachInput(canvas, world, audio, toLogical);

let last = performance.now(), frames = 0, statusTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.update(dt);
  for (const event of world.state.events.splice(0)) audio.play(event.type);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#141021';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  draw(ctx, world, audio.muted);
  frames++;
  if (shot && frames >= 4) window.__shotReady = true;
  statusTimer += dt;
  if (statusTimer > 0.8) {
    statusTimer = 0;
    const s = world.state;
    const active = world.activeUnit();
    status.textContent = s.screen === 'title'
      ? 'Salt and Cinder title screen. Press Enter to begin chapter one.'
      : 'Round ' + s.round + '. ' + (s.prompt || '') +
        (active ? ' Active: ' + active.name + ', ' + active.hp + ' HP.' : '');
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
