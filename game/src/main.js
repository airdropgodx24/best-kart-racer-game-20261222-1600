// main.js — TIDEWATER GRAND PRIX: market-stall karts racing a flooded
// harbour circuit at dawn. Race state, input, camera, particles, sound.
'use strict';
var TW = window.TW;

var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');
var VIEW_W = 1280, VIEW_H = 720;

TW.buildTrack();
TW.buildScenery();

var race = {
  state: 'menu', time: 0, raceTime: 0, countdown: 3.2,
  karts: [], crates: [], boostPads: [], slicks: [], melons: [], gulls: [],
  particles: [], standings: [], finishOrder: [],
  cam: { x: 0, y: 0, zoom: 0.94 },
  mouse: { x: 0, y: 0 }, keys: {},
  toastText: '', toastUntil: 0, placeFlash: null, muted: false,
  toast: function (kart, text) {
    if (!text || !kart.isPlayer) return;
    race.toastText = text;
    race.toastUntil = race.time + 1.9;
  },
  burst: function (x, y, colour, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 190;
      race.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.55 + Math.random() * 0.5, age: 0, colour: colour, size: 3 + Math.random() * 4,
        gravity: 240 });
    }
  },
  spawnSpark: function (kart) {
    var back = kart.angle + Math.PI + (Math.random() - 0.5);
    race.particles.push({ x: kart.x + Math.cos(back) * 22, y: kart.y + Math.sin(back) * 22,
      vx: Math.cos(back) * 130, vy: Math.sin(back) * 130, life: 0.4, age: 0,
      colour: kart.driftCharge > 0.55 ? '#ffb703' : '#78dcff', size: 3.4, gravity: 0 });
  },
  spawnFlame: function (kart) {
    var back = kart.angle + Math.PI + (Math.random() - 0.5) * 0.5;
    race.particles.push({ x: kart.x + Math.cos(back) * 28, y: kart.y + Math.sin(back) * 28,
      vx: Math.cos(back) * 230 + kart.vx * 0.25, vy: Math.sin(back) * 230 + kart.vy * 0.25,
      life: 0.34, age: 0, colour: Math.random() < 0.5 ? '#ff7a3c' : '#ffd166',
      size: 6 + Math.random() * 5, gravity: 0 });
  },
  spawnSplash: function (kart) {
    race.particles.push({ x: kart.x + (Math.random() - 0.5) * 34,
      y: kart.y + (Math.random() - 0.5) * 26,
      vx: -kart.vx * 0.25, vy: -kart.vy * 0.25 - 70, life: 0.5, age: 0,
      colour: 'rgba(210,240,250,0.9)', size: 4.5, gravity: 420 });
  },
  playerFinished: function () {
    race.state = 'finished';
    var player = race.karts[0];
    for (var i = 0; i < 130; i++) {
      race.particles.push({ x: player.x + (Math.random() - 0.5) * 420,
        y: player.y - 160 - Math.random() * 160,
        vx: (Math.random() - 0.5) * 90, vy: 40 + Math.random() * 90,
        life: 2.4 + Math.random(), age: 0,
        colour: ['#e4572e', '#ffb703', '#2e86ab', '#7fb069', '#9b5de5'][i % 5],
        size: 5 + Math.random() * 4, gravity: 130, confetti: true });
    }
    chime(player.place === 1);
  }
};
TW.race = race;

// Grid order shuffles the rivals; the player starts 4th, mid-pack.
function resetRace() {
  race.state = 'menu';
  race.raceTime = 0;
  race.countdown = 3.2;
  race.slicks = []; race.melons = []; race.gulls = [];
  race.particles = []; race.finishOrder = [];
  race.toastText = ''; race.placeFlash = null;
  race.crates = TW.cratePositions();
  race.boostPads = TW.boostPadPositions();
  var slots = [3, 0, 1, 2, 4, 5, 6, 7];
  race.karts = slots.map(function (slot, i) { return TW.makeKart(i, slot); });
  TW.updatePlaces(race);
  snapCamera();
}

function startCountdown() {
  resetRace();
  race.state = 'countdown';
  race.countdown = 3.2;
  ensureAudio();
}

function snapCamera() {
  var player = race.karts[0];
  race.cam.x = player.x + 90;
  race.cam.y = player.y - 30;
}

// --- tiny synth: engine hum, pickup blip, finish chime -----------------
var audio = null, engineOsc = null, engineGain = null;
function ensureAudio() {
  if (audio || race.muted) return;
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = audio.createOscillator();
    engineGain = audio.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 55;
    engineGain.gain.value = 0.0;
    var filter = audio.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 520;
    engineOsc.connect(filter); filter.connect(engineGain);
    engineGain.connect(audio.destination);
    engineOsc.start();
  } catch (err) { audio = null; }
}
function blip(freq, dur, type) {
  if (!audio || race.muted) return;
  var osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type || 'triangle'; osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.16, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
  osc.connect(gain); gain.connect(audio.destination);
  osc.start(); osc.stop(audio.currentTime + dur);
}
function chime(won) {
  [523, 659, 784, won ? 1047 : 659].forEach(function (f, i) {
    setTimeout(function () { blip(f, 0.34, 'triangle'); }, i * 150);
  });
}

// --- input --------------------------------------------------------------
window.addEventListener('keydown', function (e) {
  var key = e.key.toLowerCase();
  race.keys[key] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(key) >= 0) e.preventDefault();
  if (key === 'enter' && race.state === 'menu') startCountdown();
  if (key === 'r' && race.state !== 'menu') startCountdown();
  if (key === 'p' && (race.state === 'racing' || race.state === 'paused')) {
    race.state = race.state === 'paused' ? 'racing' : 'paused';
  }
  if (key === 'm') race.muted = !race.muted;
  if ((key === ' ' || key === 'e') && race.state === 'racing') {
    var before = race.karts[0].item;
    TW.useItem(race, race.karts[0]);
    if (before) blip(880, 0.14, 'square');
  }
});
window.addEventListener('keyup', function (e) { race.keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', function (e) {
  var rect = canvas.getBoundingClientRect();
  race.mouse.x = (e.clientX - rect.left) * VIEW_W / rect.width;
  race.mouse.y = (e.clientY - rect.top) * VIEW_H / rect.height;
});
canvas.addEventListener('click', function () {
  ensureAudio();
  if (race.state === 'menu' && race.mouse.x > 490 && race.mouse.x < 790 &&
      race.mouse.y > 440 && race.mouse.y < 512) startCountdown();
  else if (race.state === 'finished' && race.mouse.x > 490 && race.mouse.x < 790 &&
      race.mouse.y > 540 && race.mouse.y < 602) startCountdown();
});

function playerInput() {
  var k = race.keys;
  return {
    throttle: (k.w || k.arrowup ? 1 : 0) + (k.s || k.arrowdown ? -1 : 0),
    steer: (k.d || k.arrowright ? 1 : 0) + (k.a || k.arrowleft ? -1 : 0),
    drift: !!(k.shift || k['/'])
  };
}

// --- simulation ---------------------------------------------------------
function stepRace(dt) {
  race.time += dt;
  if (race.state === 'countdown') {
    var before = Math.ceil(race.countdown);
    race.countdown -= dt;
    if (Math.ceil(race.countdown) !== before && race.countdown > 0) blip(440, 0.16, 'square');
    if (race.countdown <= 0) {
      race.state = 'racing';
      race.raceTime = 0;
      blip(880, 0.4, 'square');
    }
  }
  if (race.state === 'racing' || race.state === 'finished') {
    if (race.state === 'racing') race.raceTime += dt;
    race.crates.forEach(function (crate) { if (crate.taken > 0) crate.taken -= dt; });
    race.karts.forEach(function (kart) {
      var input = kart.isPlayer && race.state === 'racing'
        ? playerInput() : TW.rivalInput(race, kart, dt);
      if (kart.finished) input = { throttle: 0.45, steer: input.steer, drift: false };
      TW.stepKart(kart, input, dt, race);
      TW.updateProgress(race, kart);
      TW.checkPickups(race, kart, dt);
    });
    TW.separateKarts(race.karts);
    TW.stepProjectiles(race, dt);
    TW.updatePlaces(race);
  }
  race.particles = race.particles.filter(function (p) {
    p.age += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.gravity || 0) * dt;
    if (p.confetti) p.x += Math.sin(race.time * 5 + p.y * 0.05) * 46 * dt;
    return p.age < p.life;
  });
  // Camera trails the player with a lookahead into the bend.
  var player = race.karts[0];
  var lookX = player.x + Math.cos(player.angle) * 110 + player.vx * 0.16;
  var lookY = player.y + Math.sin(player.angle) * 70 + player.vy * 0.16;
  var ease = 1 - Math.exp(-4.2 * dt);
  race.cam.x += (lookX - race.cam.x) * ease;
  race.cam.y += (lookY - race.cam.y) * ease;
  if (engineOsc && audio) {
    var rev = race.state === 'racing' ? Math.abs(player.speed) : 0;
    engineOsc.frequency.value = 52 + rev * 0.34 + (player.boostTime > 0 ? 34 : 0);
    engineGain.gain.value = race.muted ? 0 : 0.028 + Math.min(0.05, rev * 0.00012);
  }
}

// --- drawing ------------------------------------------------------------
function drawRace() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#17556b';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(race.cam.zoom, race.cam.zoom);
  ctx.translate(-race.cam.x, -race.cam.y);
  TW.drawWater(ctx, race.cam, race.time);
  TW.drawRoad(ctx, race.time);
  TW.drawPadsAndCrates(ctx, race, race.time);
  TW.drawScenery(ctx, race.cam, race.time);
  TW.drawProjectiles(ctx, race, race.time);
  race.karts.slice().sort(function (a, b) { return a.y - b.y; })
    .forEach(function (kart) { TW.drawKart(ctx, kart, race.time); });
  TW.drawGantry(ctx, race, race.time);
  race.particles.forEach(function (p) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.colour;
    if (p.confetti) ctx.fillRect(p.x, p.y, p.size, p.size * 0.55);
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
  });
  ctx.globalAlpha = 1;
  // Name plates so rivals read as people, not coloured blobs.
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  race.karts.forEach(function (kart) {
    if (Math.abs(kart.x - race.cam.x) > 700 || Math.abs(kart.y - race.cam.y) > 430) return;
    var label = kart.isPlayer ? 'YOU' : kart.style.name;
    var w = ctx.measureText(label).width + 16;
    ctx.fillStyle = kart.isPlayer ? 'rgba(228,87,46,0.92)' : 'rgba(10,32,44,0.72)';
    TW.roundRect(ctx, kart.x - w / 2, kart.y - 66, w, 21, 8); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, kart.x, kart.y - 51);
  });
  ctx.restore();

  // Dawn vignette.
  var vignette = ctx.createRadialGradient(640, 330, 420, 640, 360, 860);
  vignette.addColorStop(0, 'rgba(255,170,80,0)');
  vignette.addColorStop(1, 'rgba(40,16,40,0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (race.state !== 'menu') TW.drawHud(ctx, race);
  TW.drawCountdown(ctx, race);
  TW.drawGoFlash(ctx, race);
  if (race.state === 'menu') TW.drawTitleCard(ctx, race);
  if (race.state === 'finished') TW.drawResults(ctx, race);
  if (race.state === 'paused') {
    ctx.fillStyle = 'rgba(8,26,38,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px Trebuchet MS, sans-serif';
    ctx.fillText('PAUSED', 640, 360);
    ctx.font = '22px Trebuchet MS, sans-serif';
    ctx.fillText('P to resume · R to restart · M mute', 640, 404);
    ctx.textAlign = 'left';
  }
}

resetRace();
var scene = new URLSearchParams(window.location.search).get('scene');
if (scene && TW.stageScene) TW.stageScene(race, scene);

var lastStamp = performance.now();
function frame(stamp) {
  var dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!race.frozen && race.state !== 'paused') {
    var steps = 2;
    for (var i = 0; i < steps; i++) stepRace(dt / steps);
  } else {
    race.time += dt * 0.25; // lanterns still flicker behind the still
  }
  drawRace();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
