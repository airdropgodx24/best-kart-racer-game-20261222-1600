// race-hud.js — lap counter, position, item slot, minimap, countdown,
// toasts, the title card and the finish results, all readable shrunk.
'use strict';
var TW = window.TW;

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(10,32,44,0.72)';
  TW.roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
TW.hudPanel = panel;

TW.drawHud = function drawHud(ctx, race) {
  var player = race.karts[0];
  ctx.textAlign = 'left';

  // Lap counter, top left, impossible to miss.
  panel(ctx, 22, 20, 238, 86);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 21px Trebuchet MS, sans-serif';
  ctx.fillText('LAP', 42, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px Trebuchet MS, sans-serif';
  ctx.fillText(player.lap + ' / ' + TW.TOTAL_LAPS, 108, 84);
  if (player.lap === TW.TOTAL_LAPS && race.state === 'racing') {
    ctx.fillStyle = '#ff8fa3';
    ctx.font = 'bold 17px Trebuchet MS, sans-serif';
    ctx.fillText('FINAL LAP!', 150, 100);
  }

  // Position, top right.
  panel(ctx, 1280 - 222, 20, 200, 86);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 21px Trebuchet MS, sans-serif';
  ctx.fillText('POS', 1280 - 202, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px Trebuchet MS, sans-serif';
  ctx.fillText(player.place + ' / 8', 1280 - 140, 84);

  // Race clock under the lap panel.
  panel(ctx, 22, 118, 170, 42);
  ctx.fillStyle = '#cfe6ee';
  ctx.font = 'bold 24px Trebuchet MS, sans-serif';
  ctx.fillText('⏱ ' + TW.formatTime(race.raceTime), 38, 148);

  // Item slot, bottom left: icon plus the name in words.
  panel(ctx, 22, 720 - 118, 336, 96);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.fillText('ITEM  [SPACE]', 42, 720 - 92);
  if (player.itemRoll > 0) {
    var kinds = Object.keys(TW.ITEMS);
    var shown = kinds[Math.floor(race.time * 11) % kinds.length];
    TW.drawItemIcon(ctx, shown, 74, 720 - 52, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Trebuchet MS, sans-serif';
    ctx.fillText('rolling…', 116, 720 - 44);
  } else if (player.item) {
    TW.drawItemIcon(ctx, player.item, 74, 720 - 52, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 23px Trebuchet MS, sans-serif';
    ctx.fillText(TW.ITEMS[player.item].name, 116, 720 - 52);
    ctx.fillStyle = '#cfe6ee';
    ctx.font = '15px Trebuchet MS, sans-serif';
    ctx.fillText(TW.ITEMS[player.item].blurb, 116, 720 - 30);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 7]);
    TW.roundRect(ctx, 48, 720 - 78, 52, 52, 12); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#cfe6ee';
    ctx.font = 'bold 19px Trebuchet MS, sans-serif';
    ctx.fillText('hit a ? crate', 116, 720 - 44);
  }

  // Speed, bottom right above the minimap.
  var kmh = Math.round(Math.abs(player.speed) * 0.42);
  panel(ctx, 1280 - 196, 720 - 286, 174, 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px Trebuchet MS, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(kmh, 1280 - 96, 720 - 244);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.fillText('km/h', 1280 - 40, 720 - 244);
  ctx.textAlign = 'left';
  if (player.boostTime > 0) {
    ctx.fillStyle = '#ffb703';
    ctx.font = 'bold 20px Trebuchet MS, sans-serif';
    ctx.fillText('BOOST!', 1280 - 176, 720 - 352);
  }
  if (player.driftCharge > 0.15) {
    var charge = Math.min(1, player.driftCharge / 1.1);
    panel(ctx, 1280 - 196, 720 - 326, 174, 26);
    ctx.fillStyle = charge >= 0.5 ? '#ffb703' : '#78dcff';
    TW.roundRect(ctx, 1280 - 188, 720 - 322, 158 * charge, 10, 5); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText('DRIFT', 1280 - 184, 720 - 336);
  }

  drawMinimap(ctx, race);
  drawToast(ctx, race);
  if (race.placeFlash && race.time < race.placeFlash.until) {
    ctx.textAlign = 'center';
    ctx.fillStyle = race.placeFlash.gained ? '#51cf66' : '#ff8fa3';
    ctx.font = 'bold 54px Trebuchet MS, sans-serif';
    ctx.strokeStyle = 'rgba(10,32,44,0.8)'; ctx.lineWidth = 7;
    var label = TW.ordinal(race.placeFlash.place).toUpperCase() + ' PLACE';
    ctx.strokeText(label, 640, 150);
    ctx.fillText(label, 640, 150);
    ctx.textAlign = 'left';
  }
};

function drawMinimap(ctx, race) {
  var x = 1280 - 224, y = 720 - 214, w = 202, h = 192;
  panel(ctx, x, y, w, h, 'rgba(10,32,44,0.62)');
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.fillText('HARBOUR CIRCUIT', x + 14, y + 24);
  var sx = function (wx) { return x + w / 2 + wx * 0.072; };
  var sy = function (wy) { return y + h / 2 + 8 + wy * 0.072; };
  ctx.strokeStyle = '#cfe6ee'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  TW.samples.forEach(function (s, i) {
    if (i === 0) ctx.moveTo(sx(s.x), sy(s.y)); else ctx.lineTo(sx(s.x), sy(s.y));
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,183,3,0.9)'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(sx(TW.SHORTCUT.ax), sy(TW.SHORTCUT.ay));
  ctx.lineTo(sx(TW.SHORTCUT.bx), sy(TW.SHORTCUT.by));
  ctx.stroke();
  var start = TW.sampleAt(TW.startIndex);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx(start.x) - 5, sy(start.y) - 5, 10, 10);
  race.karts.forEach(function (kart) {
    ctx.fillStyle = kart.style.body;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(10,32,44,0.7)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 7.5 : 5.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  });
}

function drawToast(ctx, race) {
  if (!race.toastText || race.time > race.toastUntil) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Trebuchet MS, sans-serif';
  var w = ctx.measureText(race.toastText).width + 56;
  panel(ctx, 640 - w / 2, 108, w, 56, 'rgba(140,47,18,0.88)');
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(race.toastText, 640, 147);
  ctx.textAlign = 'left';
}

TW.drawCountdown = function drawCountdown(ctx, race) {
  if (race.state !== 'countdown') return;
  var n = Math.ceil(race.countdown);
  var frac = race.countdown - Math.floor(race.countdown);
  var scale = 1 + (1 - frac) * 0.35;
  ctx.save();
  ctx.translate(640, 148); ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px Trebuchet MS, sans-serif';
  ctx.strokeStyle = 'rgba(10,32,44,0.85)'; ctx.lineWidth = 16;
  ctx.strokeText(String(n), 0, 52);
  ctx.fillStyle = '#ff3b30';
  ctx.fillText(String(n), 0, 52);
  ctx.restore();
  ctx.textAlign = 'left';
};

TW.drawGoFlash = function drawGoFlash(ctx, race) {
  if (race.state !== 'racing' || race.raceTime > 1.1) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 130px Trebuchet MS, sans-serif';
  ctx.strokeStyle = 'rgba(10,32,44,0.85)'; ctx.lineWidth = 15;
  ctx.strokeText('GO!', 640, 380);
  ctx.fillStyle = '#51cf66';
  ctx.fillText('GO!', 640, 380);
  ctx.textAlign = 'left';
};

// Title card over the live grid: name, the one concrete thing, controls.
TW.drawTitleCard = function drawTitleCard(ctx, race) {
  ctx.fillStyle = 'rgba(8,26,38,0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 240, 86, 800, 330, 'rgba(10,32,44,0.88)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 25px Trebuchet MS, sans-serif';
  ctx.fillText('★  DAWN OVER THE FLOODED HARBOUR  ★', 640, 140);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Trebuchet MS, sans-serif';
  ctx.fillText('TIDEWATER', 640, 208);
  ctx.fillText('GRAND PRIX', 640, 274);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'italic bold 24px Trebuchet MS, sans-serif';
  ctx.fillText('market-stall karts racing a flooded harbour circuit at dawn', 640, 316);
  ctx.fillStyle = '#cfe6ee';
  ctx.font = '19px Trebuchet MS, sans-serif';
  ctx.fillText('8 stallholders · 3 laps · item crates · a plank-bridge shortcut', 640, 352);
  ctx.fillText('WASD drive · SHIFT drift, release to boost · SPACE use item', 640, 382);
  // Start button (mouse or Enter).
  var hover = race.mouse.x > 490 && race.mouse.x < 790 &&
    race.mouse.y > 440 && race.mouse.y < 512;
  ctx.fillStyle = hover ? '#ff7a3c' : '#e4572e';
  TW.roundRect(ctx, 490, 440, 300, 72, 18); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Trebuchet MS, sans-serif';
  ctx.fillText('🏁  START RACE', 640, 487);
  ctx.textAlign = 'left';
};

TW.drawResults = function drawResults(ctx, race) {
  var player = race.karts[0];
  ctx.fillStyle = 'rgba(8,26,38,0.30)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 64, 600, 560, 'rgba(10,32,44,0.92)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 30px Trebuchet MS, sans-serif';
  ctx.fillText(player.place === 1 ? '🏆 YOU WIN THE HARBOUR!' : '🏁 FINISH — ' +
    TW.ordinal(player.place).toUpperCase() + ' PLACE', 640, 140);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px Trebuchet MS, sans-serif';
  ctx.fillText('TIDEWATER GRAND PRIX · ' + TW.TOTAL_LAPS + ' laps · your time ' +
    TW.formatTime(player.finishTime || race.raceTime), 640, 176);
  race.standings.forEach(function (kart, i) {
    var y = 222 + i * 38;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,183,3,0.24)';
      TW.roundRect(ctx, 392, y - 28, 496, 37, 10); ctx.fill();
    }
    ctx.fillStyle = kart.style.body;
    ctx.beginPath(); ctx.arc(428, y - 8, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 23px Trebuchet MS, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(TW.ordinal(i + 1) + '   ' + kart.style.name, 456, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#cfe6ee';
    ctx.fillText(kart.finished ? TW.formatTime(kart.finishTime)
      : 'lap ' + kart.lap, 868, y);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#e4572e';
  TW.roundRect(ctx, 490, 540, 300, 62, 16); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Trebuchet MS, sans-serif';
  ctx.fillText('↻  RACE AGAIN', 640, 580);
  ctx.textAlign = 'left';
};
