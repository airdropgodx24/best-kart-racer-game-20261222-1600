// harbour-scenery.js — dawn water, the stone quay road with kerbs, the
// start gantry, market stalls, lanterns, crates and moored boats.
'use strict';
var TW = window.TW;

// Deterministic scatter so every visit sees the same harbour.
function seeded(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

TW.buildScenery = function buildScenery() {
  var rand = seeded(20261222);
  var stalls = [], lanterns = [], crates = [], boats = [], buoys = [];
  var canopyColours = ['#e4572e', '#2e86ab', '#f5a623', '#7fb069', '#9b5de5', '#bc6c25'];
  for (var i = 0; i < TW.sampleCount; i += 9) {
    var side = rand() < 0.5 ? -1 : 1;
    var lane = side * (TW.TRACK_WIDTH / 2 + 52 + rand() * 95);
    var p = TW.pointAt(i + rand() * 6, lane);
    if (TW.shortcutDistance(p.x, p.y) < 105) continue;
    var roll = rand();
    if (roll < 0.42) {
      stalls.push({ x: p.x, y: p.y, angle: p.angle + (side > 0 ? Math.PI : 0),
        colour: canopyColours[Math.floor(rand() * canopyColours.length)],
        size: 0.85 + rand() * 0.5 });
    } else if (roll < 0.68) {
      crates.push({ x: p.x, y: p.y, angle: rand() * 3, n: 2 + Math.floor(rand() * 3) });
    } else if (roll < 0.86) {
      boats.push({ x: p.x + side * 60, y: p.y, angle: rand() * Math.PI * 2,
        colour: canopyColours[Math.floor(rand() * canopyColours.length)] });
    }
  }
  for (var j = 0; j < TW.sampleCount; j += 13) {
    var lp = TW.pointAt(j, (j / 13) % 2 ? TW.TRACK_WIDTH / 2 + 16 : -TW.TRACK_WIDTH / 2 - 16);
    lanterns.push({ x: lp.x, y: lp.y, phase: rand() * 6 });
  }
  for (var b = 0; b < 46; b++) {
    var bp = TW.pointAt(rand() * TW.sampleCount, (rand() < 0.5 ? -1 : 1) * (230 + rand() * 420));
    if (TW.shortcutDistance(bp.x, bp.y) < 130) continue;
    buoys.push({ x: bp.x, y: bp.y, phase: rand() * 6 });
  }
  TW.scenery = { stalls: stalls, lanterns: lanterns, crates: crates, boats: boats, buoys: buoys };
};

TW.drawWater = function drawWater(ctx, cam, time) {
  var grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#1d6a84');
  grad.addColorStop(0.55, '#17556b');
  grad.addColorStop(1, '#0f3d52');
  ctx.fillStyle = grad;
  ctx.fillRect(cam.x - 760, cam.y - 480, 1520, 960);
  // Dawn glitter: short warm dashes drifting on the swell.
  ctx.strokeStyle = 'rgba(255,183,110,0.34)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  var step = 118;
  var x0 = Math.floor((cam.x - 720) / step) * step;
  var y0 = Math.floor((cam.y - 440) / step) * step;
  for (var x = x0; x < cam.x + 760; x += step) {
    for (var y = y0; y < cam.y + 480; y += step) {
      var h = Math.sin(x * 0.37 + y * 0.91) * 43758.5;
      var frac = h - Math.floor(h);
      if (frac < 0.42) continue;
      var wob = Math.sin(time * 1.4 + frac * 20) * 7;
      ctx.beginPath();
      ctx.moveTo(x + frac * 60 + wob, y + frac * 44);
      ctx.lineTo(x + frac * 60 + 24 + frac * 26 + wob, y + frac * 44);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(190,230,240,0.16)';
  for (var k = 0; k < 26; k++) {
    var wx = cam.x - 700 + ((k * 173 + Math.floor(time * 14)) % 1400);
    var wy = cam.y - 420 + ((k * 271) % 840);
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 34, wy); ctx.stroke();
  }
};

function roadPath(ctx, laneOffset) {
  var samples = TW.samples, m = TW.sampleCount;
  ctx.beginPath();
  for (var i = 0; i <= m; i++) {
    var s = samples[i % m];
    var x = s.x - Math.sin(s.angle) * laneOffset;
    var y = s.y + Math.cos(s.angle) * laneOffset;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

TW.drawRoad = function drawRoad(ctx, time) {
  var half = TW.TRACK_WIDTH / 2;
  // Quay shadow into the water, then the stone deck.
  ctx.save();
  ctx.translate(10, 16);
  roadPath(ctx, 0);
  ctx.strokeStyle = 'rgba(5,28,40,0.45)';
  ctx.lineWidth = TW.TRACK_WIDTH + 26; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
  roadPath(ctx, 0);
  ctx.strokeStyle = '#8a6f4d';
  ctx.lineWidth = TW.TRACK_WIDTH + 22; ctx.lineJoin = 'round'; ctx.stroke();
  roadPath(ctx, 0);
  ctx.strokeStyle = '#4c5a63';
  ctx.lineWidth = TW.TRACK_WIDTH; ctx.stroke();
  // Worn centre band where generations of stall karts have polished it.
  roadPath(ctx, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = TW.TRACK_WIDTH * 0.58; ctx.stroke();
  // Paving seams across the quay.
  ctx.strokeStyle = 'rgba(20,32,40,0.22)'; ctx.lineWidth = 3;
  for (var i = 0; i < TW.sampleCount; i += 7) {
    var a = TW.pointAt(i, -half + 8), b = TW.pointAt(i, half - 8);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Red-and-cream kerbs, the track edge you can read at a glance.
  [-half + 7, half - 7].forEach(function (lane) {
    for (var j = 0; j < TW.sampleCount; j += 3) {
      var p = TW.pointAt(j, lane), q = TW.pointAt(j + 3, lane);
      ctx.strokeStyle = (Math.floor(j / 3) % 2 === 0) ? '#e4572e' : '#fff3d6';
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
  });
  // Dashed racing line.
  ctx.strokeStyle = 'rgba(255,243,214,0.5)'; ctx.lineWidth = 4;
  ctx.setLineDash([26, 30]);
  roadPath(ctx, 0); ctx.stroke();
  ctx.setLineDash([]);
  drawShortcutBridge(ctx, time);
  drawStartLine(ctx);
};

function drawShortcutBridge(ctx, time) {
  var s = TW.SHORTCUT;
  var angle = Math.atan2(s.by - s.ay, s.bx - s.ax);
  var length = Math.hypot(s.bx - s.ax, s.by - s.ay);
  ctx.save();
  ctx.translate(s.ax, s.ay); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(5,28,40,0.4)';
  ctx.fillRect(6, -s.halfWidth + 14, length, s.halfWidth * 2);
  ctx.fillStyle = '#9a7448';
  ctx.fillRect(0, -s.halfWidth, length, s.halfWidth * 2);
  ctx.strokeStyle = 'rgba(80,55,28,0.55)'; ctx.lineWidth = 3;
  for (var x = 8; x < length; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, -s.halfWidth); ctx.lineTo(x, s.halfWidth); ctx.stroke();
  }
  ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, -s.halfWidth + 4); ctx.lineTo(length, -s.halfWidth + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, s.halfWidth - 4); ctx.lineTo(length, s.halfWidth - 4); ctx.stroke();
  // Rope rails with lanterns.
  ctx.fillStyle = '#ffb703';
  for (var lx = 40; lx < length; lx += 92) {
    [-s.halfWidth + 4, s.halfWidth - 4].forEach(function (ly) {
      ctx.beginPath(); ctx.arc(lx, ly, 6 + Math.sin(time * 3 + lx) * 0.8, 0, Math.PI * 2); ctx.fill();
    });
  }
  ctx.restore();
  // The sign that rewards the curious.
  ctx.save();
  ctx.translate(s.ax - 16, s.ay + 96); ctx.rotate(-0.32);
  ctx.fillStyle = '#6d4c2f'; ctx.fillRect(-4, 0, 8, 44);
  ctx.fillStyle = '#fff3d6';
  TW.roundRect(ctx, -74, -34, 148, 38, 8); ctx.fill();
  ctx.strokeStyle = '#8c5a2b'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#8c2f12';
  ctx.font = 'bold 21px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SHORTCUT →', 0, -8);
  ctx.restore();
}

function drawStartLine(ctx) {
  var half = TW.TRACK_WIDTH / 2;
  for (var row = 0; row < 2; row++) {
    for (var col = 0; col < 10; col++) {
      var lane = -half + (col + 0.5) * (TW.TRACK_WIDTH / 10);
      var p = TW.pointAt(TW.startIndex + row * 2.1, lane);
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.angle);
      ctx.fillStyle = (row + col) % 2 === 0 ? '#14202a' : '#fff8e7';
      ctx.fillRect(-8, -TW.TRACK_WIDTH / 20, 16, TW.TRACK_WIDTH / 10);
      ctx.restore();
    }
  }
  // Grid slots behind the line.
  ctx.strokeStyle = 'rgba(255,248,231,0.75)'; ctx.lineWidth = 3;
  for (var slot = 0; slot < 8; slot++) {
    var colS = slot % 2, rowS = Math.floor(slot / 2);
    var gp = TW.pointAt(TW.startIndex - (34 + rowS * 62) / 16.5, colS === 0 ? -42 : 42);
    ctx.save(); ctx.translate(gp.x, gp.y); ctx.rotate(gp.angle);
    ctx.strokeRect(-27, -21, 54, 42);
    ctx.restore();
  }
}

// The gantry over the start line, with countdown lamps.
TW.drawGantry = function drawGantry(ctx, race, time) {
  var half = TW.TRACK_WIDTH / 2;
  var a = TW.pointAt(TW.startIndex, -half - 26);
  var b = TW.pointAt(TW.startIndex, half + 26);
  ctx.strokeStyle = '#5d4028'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y + 8); ctx.lineTo(a.x, a.y - 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x, b.y + 8); ctx.lineTo(b.x, b.y - 150); ctx.stroke();
  var mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 168;
  var angle = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.save();
  ctx.translate(mx, my);
  ctx.fillStyle = '#8c2f12';
  TW.roundRect(ctx, -186, -30, 372, 58, 12); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  TW.roundRect(ctx, -176, -22, 352, 42, 9); ctx.fill();
  ctx.fillStyle = '#8c2f12';
  ctx.font = 'bold 25px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('TIDEWATER GRAND PRIX', 0, 8);
  // Bunting under the banner.
  var flagColours = ['#e4572e', '#f5a623', '#2e86ab', '#7fb069', '#9b5de5'];
  for (var i = 0; i < 11; i++) {
    ctx.fillStyle = flagColours[i % flagColours.length];
    var fx = -150 + i * 30;
    ctx.beginPath();
    ctx.moveTo(fx, 28); ctx.lineTo(fx + 26, 28);
    ctx.lineTo(fx + 13, 28 + 20 + Math.sin(time * 4 + i) * 3);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Countdown lamps: three reds, then green.
  var lit = race.state === 'countdown' ? Math.ceil(race.countdown) : 0;
  for (var lamp = 0; lamp < 3; lamp++) {
    var lp = { x: mx - 44 + lamp * 44, y: my + 78 };
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(lp.x, lp.y - 128, 17, 0, Math.PI * 2); ctx.fill();
    var on = race.state === 'racing' && race.raceTime < 1.2 ? '#51cf66'
      : (lit > lamp ? '#ff3b30' : '#4a3a3a');
    ctx.fillStyle = on;
    ctx.beginPath(); ctx.arc(lp.x, lp.y - 128, 12, 0, Math.PI * 2); ctx.fill();
  }
};

TW.drawScenery = function drawScenery(ctx, cam, time) {
  var sc = TW.scenery;
  function near(x, y) { return Math.abs(x - cam.x) < 820 && Math.abs(y - cam.y) < 540; }
  sc.buoys.forEach(function (buoy) {
    if (!near(buoy.x, buoy.y)) return;
    var bob = Math.sin(time * 1.8 + buoy.phase) * 3;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(buoy.x, buoy.y + bob, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(buoy.x - 9, buoy.y + bob - 3, 18, 6);
  });
  sc.boats.forEach(function (boat) {
    if (!near(boat.x, boat.y)) return;
    ctx.save(); ctx.translate(boat.x, boat.y + Math.sin(time + boat.angle) * 3);
    ctx.rotate(boat.angle);
    ctx.fillStyle = 'rgba(5,28,40,0.35)';
    ctx.beginPath(); ctx.ellipse(6, 10, 52, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = boat.colour;
    ctx.beginPath();
    ctx.moveTo(-52, 0); ctx.quadraticCurveTo(-30, -20, 34, -15);
    ctx.quadraticCurveTo(58, 0, 34, 15); ctx.quadraticCurveTo(-30, 20, -52, 0);
    ctx.fill();
    ctx.fillStyle = '#f7e8d0'; ctx.fillRect(-26, -11, 48, 22);
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -46); ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,231,0.95)';
    ctx.beginPath(); ctx.moveTo(4, -44); ctx.lineTo(4, -8); ctx.lineTo(26, -8); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  sc.crates.forEach(function (crate) {
    if (!near(crate.x, crate.y)) return;
    ctx.save(); ctx.translate(crate.x, crate.y); ctx.rotate(crate.angle);
    for (var i = 0; i < crate.n; i++) {
      ctx.fillStyle = i % 2 ? '#96683e' : '#b07d4f';
      var ox = (i % 2) * 30 - 15, oy = Math.floor(i / 2) * 30 - 15 - (i === 2 ? 8 : 0);
      ctx.fillRect(ox, oy, 29, 29);
      ctx.strokeStyle = 'rgba(70,45,20,0.65)'; ctx.lineWidth = 2;
      ctx.strokeRect(ox, oy, 29, 29);
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + 29, oy + 29); ctx.stroke();
    }
    ctx.restore();
  });
  sc.stalls.forEach(function (stall) {
    if (!near(stall.x, stall.y)) return;
    ctx.save(); ctx.translate(stall.x, stall.y); ctx.rotate(stall.angle);
    ctx.scale(stall.size, stall.size);
    ctx.fillStyle = 'rgba(5,28,40,0.35)';
    ctx.beginPath(); ctx.ellipse(8, 22, 58, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-46, -6, 92, 34);
    ctx.fillStyle = '#6d4525'; ctx.fillRect(-46, 20, 92, 8);
    // Goods on the counter: fruit-bright dots.
    var goods = ['#ffb703', '#e4572e', '#7fb069', '#f5a623', '#bc6c25'];
    for (var g = 0; g < 9; g++) {
      ctx.fillStyle = goods[g % goods.length];
      ctx.beginPath(); ctx.arc(-36 + g * 9, 4 + (g % 2) * 9, 6, 0, Math.PI * 2); ctx.fill();
    }
    // Striped awning, lifted toward the dawn.
    ctx.save(); ctx.translate(0, -26);
    ctx.fillStyle = '#fff3d6';
    TW.roundRect(ctx, -54, -24, 108, 46, 8); ctx.fill(); ctx.clip();
    ctx.fillStyle = stall.colour;
    for (var sIdx = -3; sIdx < 4; sIdx += 2) ctx.fillRect(sIdx * 16, -24, 16, 46);
    ctx.restore();
    ctx.strokeStyle = 'rgba(60,40,20,0.5)'; ctx.lineWidth = 2;
    TW.roundRect(ctx, -54, -50, 108, 46, 8); ctx.stroke();
    ctx.fillStyle = stall.colour;
    for (var e = 0; e < 7; e++) {
      ctx.beginPath(); ctx.arc(-46 + e * 15.5, -4, 7.5, 0, Math.PI); ctx.fill();
    }
    ctx.restore();
  });
  sc.lanterns.forEach(function (lantern) {
    if (!near(lantern.x, lantern.y)) return;
    var glow = 0.75 + Math.sin(time * 3 + lantern.phase) * 0.25;
    ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lantern.x, lantern.y + 6);
    ctx.lineTo(lantern.x, lantern.y - 30); ctx.stroke();
    ctx.fillStyle = 'rgba(255,183,3,' + (0.22 * glow) + ')';
    ctx.beginPath(); ctx.arc(lantern.x, lantern.y - 38, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb703';
    TW.roundRect(ctx, lantern.x - 7, lantern.y - 47, 14, 18, 5); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    TW.roundRect(ctx, lantern.x - 3.5, lantern.y - 43, 7, 10, 3); ctx.fill();
  });
};

// Boost pads and item crates, drawn on the road.
TW.drawPadsAndCrates = function drawPadsAndCrates(ctx, race, time) {
  race.boostPads.forEach(function (pad) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    var pulse = 0.75 + Math.sin(time * 6) * 0.25;
    ctx.fillStyle = 'rgba(20,60,80,0.75)';
    TW.roundRect(ctx, -30, -34, 60, 68, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,183,3,' + pulse + ')'; ctx.lineWidth = 4;
    [-16, 2, 20].forEach(function (ox) {
      ctx.beginPath();
      ctx.moveTo(ox - 10, -22); ctx.lineTo(ox + 8, 0); ctx.lineTo(ox - 10, 22);
      ctx.stroke();
    });
    ctx.restore();
  });
  race.crates.forEach(function (crate) {
    if (crate.taken > 0) return;
    var bob = Math.sin(time * 3.2 + crate.bob) * 4;
    ctx.fillStyle = 'rgba(5,28,40,0.35)';
    ctx.beginPath(); ctx.ellipse(crate.x + 3, crate.y + 16, 21, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(crate.x, crate.y + bob);
    ctx.fillStyle = 'rgba(255,183,3,0.28)';
    ctx.beginPath(); ctx.arc(0, 0, 30 + Math.sin(time * 4 + crate.bob) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e4572e';
    TW.roundRect(ctx, -19, -19, 38, 38, 8); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    TW.roundRect(ctx, -19, -7, 38, 14, 4); ctx.fill();
    ctx.fillStyle = '#8c2f12';
    ctx.font = 'bold 27px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('?', 0, 10);
    ctx.strokeStyle = '#7a2d10'; ctx.lineWidth = 2.6;
    TW.roundRect(ctx, -19, -19, 38, 38, 8); ctx.stroke();
    ctx.restore();
  });
};
