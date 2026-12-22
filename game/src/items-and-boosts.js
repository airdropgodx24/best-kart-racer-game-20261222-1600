// items-and-boosts.js — harbour items that read before they hit:
// Lantern Flare boost, Ink Pot slick, Gull Dive, Tide Shield, Melon roll.
// Trailing karts draw stronger items, so races swing back.
'use strict';
var TW = window.TW;

TW.ITEMS = {
  flare:  { name: 'LANTERN FLARE', blurb: 'a burst of dawn-light speed' },
  ink:    { name: 'INK POT',       blurb: 'a slick dropped astern' },
  gull:   { name: 'GULL DIVE',     blurb: 'a gull stoops on the kart ahead' },
  shield: { name: 'TIDE SHIELD',   blurb: 'a bubble that shrugs off one hit' },
  melon:  { name: 'MELON ROLL',    blurb: 'a harbour melon, bowled forward' }
};

// Comeback weighting: the further back you are, the better the crate.
TW.rollItem = function rollItem(place) {
  var table = place <= 2
    ? ['ink', 'melon', 'shield', 'flare', 'ink', 'melon']
    : place <= 5
      ? ['flare', 'gull', 'melon', 'ink', 'shield', 'flare']
      : ['flare', 'flare', 'gull', 'gull', 'shield', 'melon'];
  return table[Math.floor(Math.random() * table.length)];
};

TW.drawItemIcon = function drawItemIcon(ctx, kind, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(10,32,44,0.55)';
  ctx.beginPath(); ctx.arc(0, 2, r + 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b07d2b'; ctx.lineWidth = 2; ctx.stroke();
  if (kind === 'flare') {
    ctx.fillStyle = '#e4572e'; roundIcon(ctx, -r * 0.45, -r * 0.75, r * 0.9, r * 1.5, 4); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.32, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8c2f12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.35); ctx.lineTo(r * 0.45, -r * 0.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.35); ctx.lineTo(r * 0.45, r * 0.35); ctx.stroke();
  } else if (kind === 'ink') {
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.ellipse(0, r * 0.15, r * 0.62, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7e57c2';
    ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.1, r * 0.22, r * 0.3, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(r * 0.55, -r * 0.55, r * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'gull') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 0.55, r * 0.38, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.28, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5b7a8c'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.1);
    ctx.quadraticCurveTo(-r * 0.1, -r * 0.85, r * 0.35, -r * 0.45); ctx.stroke();
    ctx.fillStyle = '#f5a623';
    ctx.beginPath(); ctx.moveTo(r * 0.7, -r * 0.3); ctx.lineTo(r * 1.05, -r * 0.18);
    ctx.lineTo(r * 0.68, -r * 0.05); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(r * 0.52, -r * 0.36, 2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'shield') {
    ctx.strokeStyle = '#2e86ab'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(120,220,255,0.45)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.25, r * 0.34, Math.PI * 0.9, Math.PI * 1.55); ctx.stroke();
  } else if (kind === 'melon') {
    ctx.fillStyle = '#386641';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a7c957'; ctx.lineWidth = 3;
    [-0.45, 0, 0.45].forEach(function (o) {
      ctx.beginPath(); ctx.ellipse(o * r, 0, r * 0.22, r * 0.74, 0, 0, Math.PI * 2); ctx.stroke();
    });
  }
  ctx.restore();
};
function roundIcon(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A hit spins a kart exactly once, unless the Tide Shield eats it.
TW.hitKart = function hitKart(race, kart, sourceName) {
  if (kart.finished || kart.spinTime > 0) return false;
  if (kart.shieldTime > 0) {
    kart.shieldTime = 0;
    kart.boostTime = Math.max(kart.boostTime, 0.7);
    race.burst(kart.x, kart.y, '#78dcff', 16);
    race.toast(kart, kart.isPlayer ? 'TIDE SHIELD HELD!' : '');
    return false;
  }
  kart.spinTime = 1.15;
  kart.spinDir = Math.random() < 0.5 ? -1 : 1;
  kart.boostTime = 0;
  race.burst(kart.x, kart.y, '#ffd166', 14);
  race.toast(kart, kart.isPlayer ? 'SPUN BY ' + sourceName + '!' : '');
  return true;
};

TW.useItem = function useItem(race, kart) {
  if (!kart.item || kart.itemRoll > 0 || kart.spinTime > 0) return;
  var kind = kart.item;
  kart.item = null;
  if (kind === 'flare') {
    kart.boostTime = Math.max(kart.boostTime, 2.1);
    race.burst(kart.x, kart.y, '#ffb703', 18);
    race.toast(kart, kart.isPlayer ? 'LANTERN FLARE!' : '');
  } else if (kind === 'shield') {
    kart.shieldTime = 7;
    race.toast(kart, kart.isPlayer ? 'TIDE SHIELD UP' : '');
  } else if (kind === 'ink') {
    race.slicks.push({
      x: kart.x - Math.cos(kart.angle) * 44,
      y: kart.y - Math.sin(kart.angle) * 44,
      owner: kart.id, age: 0, life: 14
    });
  } else if (kind === 'melon') {
    race.melons.push({
      x: kart.x + Math.cos(kart.angle) * 42,
      y: kart.y + Math.sin(kart.angle) * 42,
      vx: Math.cos(kart.angle) * 560 + kart.vx * 0.4,
      vy: Math.sin(kart.angle) * 560 + kart.vy * 0.4,
      owner: kart.id, age: 0, life: 3.2, roll: 0
    });
  } else if (kind === 'gull') {
    var ahead = null, bestGap = Infinity;
    race.karts.forEach(function (other) {
      if (other === kart || other.finished) return;
      var gap = other.progress - kart.progress;
      if (gap > 2 && gap < bestGap) { bestGap = gap; ahead = other; }
    });
    if (ahead) {
      race.gulls.push({
        x: kart.x, y: kart.y - 90, target: ahead, owner: kart.id,
        age: 0, flap: Math.random() * 6
      });
      race.toast(kart, kart.isPlayer ? 'GULL AWAY — after ' + ahead.style.name + '!' : '');
    } else {
      kart.boostTime = Math.max(kart.boostTime, 1.2);
    }
  }
};

// Advance slicks, melons and gulls; resolve their hits.
TW.stepProjectiles = function stepProjectiles(race, dt) {
  race.slicks = race.slicks.filter(function (s) {
    s.age += dt;
    if (s.age > s.life) return false;
    if (s.age > 0.8) {
      race.karts.forEach(function (kart) {
        if (kart.id !== s.owner && Math.hypot(kart.x - s.x, kart.y - s.y) < 34) {
          if (TW.hitKart(race, kart, 'INK')) s.life = 0;
        }
      });
    }
    return s.life > 0;
  });
  race.melons = race.melons.filter(function (m) {
    m.age += dt; m.roll += dt * 12;
    m.x += m.vx * dt; m.y += m.vy * dt;
    var hit = false;
    race.karts.forEach(function (kart) {
      if (kart.id !== m.owner && m.age > 0.25 &&
          Math.hypot(kart.x - m.x, kart.y - m.y) < 36) {
        if (TW.hitKart(race, kart, 'A MELON')) hit = true;
      }
    });
    return !hit && m.age < m.life;
  });
  race.gulls = race.gulls.filter(function (g) {
    g.age += dt; g.flap += dt * 16;
    var t = g.target;
    var dx = t.x - g.x, dy = t.y - g.y;
    var d = Math.hypot(dx, dy) || 1;
    var speed = 520 + g.age * 260;
    g.x += dx / d * speed * dt;
    g.y += dy / d * speed * dt;
    if (d < 40) {
      TW.hitKart(race, t, 'A GULL');
      race.burst(t.x, t.y - 20, '#ffffff', 12);
      return false;
    }
    return g.age < 4 && !t.finished;
  });
};

TW.drawProjectiles = function drawProjectiles(ctx, race, time) {
  race.slicks.forEach(function (s) {
    ctx.fillStyle = 'rgba(24,20,48,0.82)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 34, 22, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(126,87,194,0.55)';
    ctx.beginPath(); ctx.ellipse(s.x - 8, s.y - 5, 15, 8, 0.4, 0, Math.PI * 2); ctx.fill();
  });
  race.melons.forEach(function (m) {
    ctx.fillStyle = 'rgba(6,30,42,0.3)';
    ctx.beginPath(); ctx.ellipse(m.x + 3, m.y + 8, 17, 9, 0, 0, Math.PI * 2); ctx.fill();
    TW.drawItemIcon(ctx, 'melon', m.x, m.y, 16);
  });
  race.gulls.forEach(function (g) {
    var lift = Math.max(0, 46 - g.age * 60);
    var flap = Math.sin(g.flap) * 15;
    ctx.save();
    ctx.translate(g.x, g.y - lift);
    ctx.fillStyle = 'rgba(6,30,42,0.28)';
    ctx.beginPath(); ctx.ellipse(4, lift + 10, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#eef6f8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, flap); ctx.quadraticCurveTo(-8, -8, 0, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, flap); ctx.quadraticCurveTo(8, -8, 0, 0); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -5, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5a623';
    ctx.beginPath(); ctx.moveTo(23, -6); ctx.lineTo(35, -2); ctx.lineTo(22, 1); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
};
