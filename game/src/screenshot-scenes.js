// screenshot-scenes.js — staged stills for the dossier (?scene=grid etc).
// Each scene puts the real karts, items and HUD into a race moment and
// freezes the simulation so the screenshot is a true render of the game.
'use strict';
var TW = window.TW;

// Place a kart at a lap fraction, in a lane, at racing speed.
function place(race, kart, frac, lane, lap, speed) {
  var idx = TW.startIndex + frac * TW.sampleCount;
  var p = TW.pointAt(idx, lane);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.vx = Math.cos(p.angle) * speed;
  kart.vy = Math.sin(p.angle) * speed;
  kart.speed = speed;
  kart.sampleIndex = ((Math.round(idx) % TW.sampleCount) + TW.sampleCount) % TW.sampleCount;
  kart.progress = (lap - 1) * TW.sampleCount + frac * TW.sampleCount;
  kart.lap = lap;
  kart.wheelSpin = kart.id * 1.3;
}

function scatterFlames(race, kart, count) {
  for (var i = 0; i < count; i++) {
    var back = kart.angle + Math.PI + (i % 5 - 2) * 0.14;
    var dist = 30 + i * 4.5;
    race.particles.push({
      x: kart.x + Math.cos(back) * dist, y: kart.y + Math.sin(back) * dist,
      vx: 0, vy: 0, life: 9, age: i * 0.12,
      colour: i % 2 ? '#ff7a3c' : '#ffd166', size: 13 - i * 0.7, gravity: 0
    });
  }
}
function scatterSparks(race, kart, count) {
  for (var i = 0; i < count; i++) {
    var back = kart.angle + Math.PI + 0.5 + (i % 4) * 0.16;
    race.particles.push({
      x: kart.x + Math.cos(back) * (24 + i * 5),
      y: kart.y + Math.sin(back) * (24 + i * 5),
      vx: 0, vy: 0, life: 9, age: 0, colour: '#ffb703', size: 4, gravity: 0
    });
  }
}

TW.stageScene = function stageScene(race, scene) {
  race.frozen = true;
  var hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
  document.getElementById('stage').style.width = '1280px';
  race.time = 12.4;
  var player = race.karts[0];

  if (scene === 'grid') {
    // Cover: eight stall karts on the chequered grid under the gantry,
    // countdown lamp lit, item crates waiting up the quay.
    race.state = 'countdown';
    race.countdown = 2.4;
    race.raceTime = 0;
    var start = TW.sampleAt(TW.startIndex);
    race.cam.x = start.x - 40;
    race.cam.y = start.y - 66;
    race.cam.zoom = 0.82;
    player.item = null;
  } else if (scene === 'drift') {
    // Lap 2, drifting the east bend on boost, crates and the shortcut
    // sign ahead, rivals either side.
    race.state = 'racing';
    race.raceTime = 74.36;
    place(race, player, 0.345, -18, 2, 470);
    player.boostTime = 1.4;
    player.drift = 1; player.driftDir = -1; player.driftCharge = 0.95;
    player.angle -= 0.34;
    player.item = 'flare';
    place(race, race.karts[1], 0.358, 48, 2, 430);
    place(race, race.karts[2], 0.334, 42, 2, 415);
    place(race, race.karts[3], 0.324, -50, 2, 405);
    place(race, race.karts[4], 0.366, -14, 2, 425);
    place(race, race.karts[5], 0.314, 16, 2, 390);
    place(race, race.karts[6], 0.304, -42, 2, 380);
    place(race, race.karts[7], 0.376, 34, 2, 420);
    scatterFlames(race, player, 13);
    scatterSparks(race, player, 10);
    race.cam.x = player.x + 120;
    race.cam.y = player.y - 30;
    race.cam.zoom = 0.88;
    race.toastText = 'DRIFT BOOST!';
    race.toastUntil = race.time + 99;
  } else if (scene === 'item') {
    // The comeback: your gull spins the leader, shield up, ink astern.
    race.state = 'racing';
    race.raceTime = 121.08;
    place(race, player, 0.585, -24, 3, 430);
    player.shieldTime = 5;
    player.item = 'melon';
    var leader = race.karts[2];
    place(race, leader, 0.600, 14, 3, 60);
    leader.spinTime = 0.9; leader.spinDir = 1;
    leader.angle += 1.9;
    place(race, race.karts[1], 0.577, 54, 3, 410);
    place(race, race.karts[3], 0.570, 36, 3, 400);
    place(race, race.karts[4], 0.562, -52, 3, 395);
    place(race, race.karts[5], 0.554, 8, 3, 385);
    place(race, race.karts[6], 0.546, -34, 3, 415);
    place(race, race.karts[7], 0.538, -16, 3, 375);
    race.gulls.push({ x: leader.x - 26, y: leader.y - 18, target: leader,
      owner: 0, age: 0.9, flap: 2.2 });
    race.slicks.push({ x: player.x - Math.cos(player.angle) * 96,
      y: player.y - Math.sin(player.angle) * 96, owner: 3, age: 2, life: 12 });
    race.melons.push({ x: player.x + Math.cos(player.angle) * 150,
      y: player.y + Math.sin(player.angle) * 150, vx: 0, vy: 0,
      owner: 0, age: 1, life: 3, roll: 2 });
    race.burst(leader.x, leader.y - 16, '#ffffff', 0);
    for (var f = 0; f < 12; f++) {
      race.particles.push({ x: leader.x + (f % 4 - 1.5) * 17,
        y: leader.y - 30 + Math.floor(f / 4) * 15, vx: 0, vy: 0,
        life: 9, age: 0, colour: '#ffffff', size: 4.2, gravity: 0 });
    }
    race.cam.x = player.x + 110;
    race.cam.y = player.y - 36;
    race.cam.zoom = 0.95;
    race.toastText = 'GULL DIVE — Saffron spins!';
    race.toastUntil = race.time + 99;
  } else if (scene === 'finish') {
    // Across the chequered line first, confetti falling, results up.
    race.state = 'finished';
    race.raceTime = 168.42;
    place(race, player, 0.012, -16, 3, 380);
    player.progress = TW.TOTAL_LAPS * TW.sampleCount + 9;
    player.finished = true;
    player.finishTime = 168.42;
    var gaps = [0.995, 0.988, 0.980, 0.972, 0.964, 0.955, 0.946];
    for (var i = 1; i < 8; i++) {
      place(race, race.karts[i], gaps[i - 1], (i % 2 ? 40 : -44), 3, 400 - i * 7);
      race.karts[i].progress = (TW.TOTAL_LAPS - 1) * TW.sampleCount +
        gaps[i - 1] * TW.sampleCount;
    }
    for (var c = 0; c < 90; c++) {
      race.particles.push({
        x: player.x + ((c * 67) % 760) - 380,
        y: player.y - 230 + ((c * 41) % 330),
        vx: 0, vy: 0, life: 99, age: 0,
        colour: ['#e4572e', '#ffb703', '#2e86ab', '#7fb069', '#9b5de5'][c % 5],
        size: 6 + (c % 4), gravity: 0, confetti: true
      });
    }
    race.cam.x = player.x + 60;
    race.cam.y = player.y - 56;
    race.cam.zoom = 0.9;
  }
  TW.updatePlaces(race);
  race.placeFlash = null;
};
