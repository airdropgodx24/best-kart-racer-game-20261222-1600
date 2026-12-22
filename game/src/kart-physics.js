// kart-physics.js — market-stall karts: grip, drift-and-release boost,
// harbour-water drag, spins, and how each kart is drawn (canopy and all).
'use strict';
var TW = window.TW;

// Eight stallholders, distinct by colour, canopy stripe and scarf.
TW.RACERS = [
  { name: 'YOU · Marigold', body: '#f5a623', canopy: '#fff3d6', stripe: '#e4572e', scarf: '#e4572e' },
  { name: 'Brine',   body: '#2e86ab', canopy: '#e8f6fb', stripe: '#2e86ab', scarf: '#ffd166' },
  { name: 'Saffron', body: '#e4572e', canopy: '#ffe9d6', stripe: '#8c2f12', scarf: '#2e86ab' },
  { name: 'Gull',    body: '#f2f2f2', canopy: '#dfe9ec', stripe: '#5b7a8c', scarf: '#e4572e' },
  { name: 'Pepper',  body: '#7fb069', canopy: '#f0f7e4', stripe: '#386641', scarf: '#f5a623' },
  { name: 'Miso',    body: '#bc6c25', canopy: '#f7e8d0', stripe: '#606c38', scarf: '#fefae0' },
  { name: 'Tern',    body: '#9b5de5', canopy: '#f1e8fd', stripe: '#5a189a', scarf: '#00f5d4' },
  { name: 'Cobble',  body: '#577590', canopy: '#e3ecf2', stripe: '#243b53', scarf: '#f9c74f' }
];

TW.makeKart = function makeKart(i, gridSlot) {
  var col = gridSlot % 2, row = Math.floor(gridSlot / 2);
  var back = 34 + row * 62, lane = col === 0 ? -42 : 42;
  var p = TW.pointAt(TW.startIndex - back / 16.5, lane);
  return {
    id: i, isPlayer: i === 0, style: TW.RACERS[i],
    x: p.x, y: p.y, angle: p.angle, vx: 0, vy: 0,
    sampleIndex: ((TW.startIndex - Math.round(back / 16.5)) % TW.sampleCount + TW.sampleCount) % TW.sampleCount,
    progress: -back / 16.5 - gridSlot * 0.01, gridSlot: gridSlot, lap: 1, place: gridSlot + 1,
    drift: 0, driftDir: 0, driftCharge: 0, boostTime: 0, spinTime: 0,
    shieldTime: 0, item: null, itemRoll: 0, finished: false, finishTime: 0,
    aiLane: lane, aiSkill: 0.9 + ((i * 37) % 10) / 55, aiItemTimer: 4 + i,
    wheelSpin: 0, splashTimer: 0, offStone: false, speed: 0
  };
};

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
TW.wrapAngle = wrapAngle;

// One physics step. input: {throttle -1..1, steer -1..1, drift bool}
TW.stepKart = function stepKart(kart, input, dt, race) {
  var fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  var fwd = kart.vx * fx + kart.vy * fy;
  var lat = -kart.vx * fy + kart.vy * fx;
  kart.speed = fwd;

  if (kart.spinTime > 0) {
    kart.spinTime -= dt;
    kart.angle += dt * 11 * (kart.spinDir || 1);
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
    kart.drift = 0; kart.driftCharge = 0;
    moveKart(kart, dt);
    return;
  }

  var near = TW.nearestSample(kart.x, kart.y, kart.sampleIndex);
  kart.offStone = !(near.distance < TW.TRACK_WIDTH / 2 ||
    TW.shortcutDistance(kart.x, kart.y) < TW.SHORTCUT.halfWidth);

  var boosting = kart.boostTime > 0;
  if (boosting) kart.boostTime -= dt;
  var topSpeed = boosting ? 560 : 405;
  if (kart.offStone && !boosting) topSpeed = 150;

  var accel = boosting ? 430 : 300;
  if (input.throttle > 0 && fwd < topSpeed) fwd += accel * input.throttle * dt;
  if (input.throttle < 0) fwd += (fwd > 8 ? -520 : -190) * dt;
  if (input.throttle === 0) fwd -= fwd * 0.55 * dt;
  if (kart.offStone) fwd -= fwd * 1.5 * dt;
  fwd -= fwd * Math.abs(fwd) * 0.00042 * dt * 60 * 0.016;

  // Drift: hold drift while steering at speed; charge, release, boost.
  var wantDrift = input.drift && Math.abs(input.steer) > 0.1 && fwd > 165;
  if (wantDrift && kart.drift === 0) { kart.drift = 1; kart.driftDir = Math.sign(input.steer); }
  if (kart.drift && (!input.drift || fwd < 90)) {
    if (kart.driftCharge > 0.55) {
      kart.boostTime = Math.max(kart.boostTime, 0.55 + Math.min(1.15, kart.driftCharge * 0.55));
      race.toast(kart, kart.isPlayer ? 'DRIFT BOOST!' : '');
    }
    kart.drift = 0; kart.driftCharge = 0;
  }
  if (kart.drift) {
    kart.driftCharge += dt;
    kart.angle += kart.driftDir * 2.55 * dt * Math.min(1, fwd / 300);
    lat += kart.driftDir * fwd * 0.85 * dt;
    if (Math.random() < 0.85) race.spawnSpark(kart);
  } else {
    var steerPower = 2.35 * Math.min(1, Math.abs(fwd) / 190) * (fwd < 0 ? -1 : 1);
    kart.angle += input.steer * steerPower * dt;
  }

  var grip = kart.drift ? 2.1 : 9.5;
  lat *= Math.exp(-grip * dt);
  kart.vx = fx * fwd - fy * lat;
  kart.vy = fy * fwd + fx * lat;
  kart.wheelSpin += fwd * dt * 0.09;
  moveKart(kart, dt);

  if (boosting && Math.random() < 0.9) race.spawnFlame(kart);
  if (kart.offStone && Math.abs(fwd) > 60) {
    kart.splashTimer -= dt;
    if (kart.splashTimer <= 0) { kart.splashTimer = 0.07; race.spawnSplash(kart); }
  }
  if (kart.shieldTime > 0) kart.shieldTime -= dt;
};

function moveKart(kart, dt) {
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
}

// Kart against kart: a firm shove, never a launch.
TW.separateKarts = function separateKarts(karts) {
  for (var i = 0; i < karts.length; i++) {
    for (var j = i + 1; j < karts.length; j++) {
      var a = karts[i], b = karts[j];
      var dx = b.x - a.x, dy = b.y - a.y;
      var d2 = dx * dx + dy * dy;
      if (d2 > 1 && d2 < 46 * 46) {
        var d = Math.sqrt(d2), push = (46 - d) / 2;
        var ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        var bump = 26;
        a.vx -= ux * bump; a.vy -= uy * bump;
        b.vx += ux * bump; b.vy += uy * bump;
      }
    }
  }
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
TW.roundRect = roundRect;

// Draw one kart facing +x in local space: stall canopy, crates, driver.
TW.drawKart = function drawKart(ctx, kart, time) {
  var s = kart.style;
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Soft dawn shadow, offset toward the water.
  ctx.fillStyle = 'rgba(6,30,42,0.35)';
  ctx.beginPath(); ctx.ellipse(5, 9, 30, 17, kart.angle, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(kart.angle);

  // Wheels with spinning spokes.
  ctx.fillStyle = '#1d2731';
  [[15, -17], [15, 17], [-16, -18], [-16, 18]].forEach(function (w) {
    ctx.save(); ctx.translate(w[0], w[1]);
    roundRect(ctx, -8, -5, 16, 10, 4); ctx.fill();
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(kart.wheelSpin) * 5, Math.sin(kart.wheelSpin) * 3);
    ctx.lineTo(-Math.cos(kart.wheelSpin) * 5, -Math.sin(kart.wheelSpin) * 3);
    ctx.stroke(); ctx.restore();
  });

  // Body and nose.
  ctx.fillStyle = s.body;
  roundRect(ctx, -24, -16, 50, 32, 11); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  roundRect(ctx, 4, -13, 20, 10, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.45)'; ctx.lineWidth = 2;
  roundRect(ctx, -24, -16, 50, 32, 11); ctx.stroke();

  // Cargo crates behind the seat.
  ctx.fillStyle = '#b07d4f'; roundRect(ctx, -24, -14, 13, 12, 2); ctx.fill();
  ctx.fillStyle = '#96683e'; roundRect(ctx, -24, 2, 13, 12, 2); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,20,0.6)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(-24, -14, 13, 12); ctx.strokeRect(-24, 2, 13, 12);

  // Driver: helmet, face, flying scarf.
  var scarfWave = Math.sin(time * 9 + kart.id * 2.1) * 3;
  ctx.fillStyle = s.scarf;
  ctx.beginPath();
  ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-20, -4 + scarfWave, -31, 2 + scarfWave);
  ctx.quadraticCurveTo(-19, 6 + scarfWave, -6, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(-1, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = s.stripe;
  ctx.beginPath(); ctx.arc(-2.5, 0, 8.5, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(3.5, -3, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.5, 3, 1.6, 0, Math.PI * 2); ctx.fill();

  // Market-stall canopy on four poles, striped in the racer's colours.
  ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 2.4;
  [[13, -15], [13, 15], [-13, -15], [-13, 15]].forEach(function (p) {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - 2, p[1] * 1.06); ctx.stroke();
  });
  ctx.save();
  ctx.translate(-9, -4);
  ctx.fillStyle = s.canopy;
  roundRect(ctx, -16, -17, 32, 34, 7); ctx.fill();
  ctx.clip();
  ctx.fillStyle = s.stripe;
  for (var i = -2; i < 3; i += 2) ctx.fillRect(-16, i * 8, 32, 8);
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,30,40,0.4)'; ctx.lineWidth = 1.6;
  roundRect(ctx, -25, -21, 32, 34, 7); ctx.stroke();
  // Scalloped canopy edge.
  ctx.fillStyle = s.stripe;
  for (var e = 0; e < 5; e++) {
    ctx.beginPath(); ctx.arc(-22 + e * 7.2, 13, 3.8, 0, Math.PI); ctx.fill();
  }

  // Headlamp glow at dawn.
  ctx.fillStyle = 'rgba(255,214,120,0.85)';
  ctx.beginPath(); ctx.arc(26, -9, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(26, 9, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Held item floats above the canopy where rivals can read it.
  if (kart.item && kart.itemRoll <= 0) {
    TW.drawItemIcon(ctx, kart.item, kart.x, kart.y - 42 + Math.sin(time * 4 + kart.id) * 2.5, 13);
  }
  if (kart.shieldTime > 0) {
    ctx.strokeStyle = 'rgba(120,220,255,0.85)'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(120,220,255,0.16)';
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 40 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  if (kart.spinTime > 0) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    for (var st = 0; st < 3; st++) {
      var a = time * 7 + st * 2.1;
      ctx.fillText('★', kart.x + Math.cos(a) * 26, kart.y - 34 + Math.sin(a) * 7);
    }
  }
};
