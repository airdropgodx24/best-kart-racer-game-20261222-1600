// lap-and-positions.js — unwrapped centreline progress, lap counting,
// live places, crate pickups, boost pads and the finish.
'use strict';
var TW = window.TW;

// Fold each kart's nearest sample into a continuous progress number so
// laps and places survive the start-line wrap and the shortcut.
TW.updateProgress = function updateProgress(race, kart) {
  var near = TW.nearestSample(kart.x, kart.y, kart.sampleIndex);
  if (TW.shortcutDistance(kart.x, kart.y) < TW.SHORTCUT.halfWidth + 18) {
    near = { index: TW.bridgeSampleIndex(kart.x, kart.y), distance: 0 };
  }
  var m = TW.sampleCount;
  var delta = near.index - kart.sampleIndex;
  if (delta > m / 2) delta -= m;
  if (delta < -m / 2) delta += m;
  // On the bridge the nearest sample races ahead, and where the loop
  // folds near itself it can snap sideways: only trust steps a kart
  // could actually drive in one frame, and keep the old anchor else.
  kart.progress += Math.max(-8, Math.min(8, delta));
  kart.sampleIndex = near.index;
  var raceSamples = kart.progress;
  kart.lap = Math.max(1, Math.min(TW.TOTAL_LAPS,
    Math.floor(raceSamples / m) + 1));
  if (!kart.finished && raceSamples >= TW.TOTAL_LAPS * m) {
    kart.finished = true;
    kart.finishTime = race.raceTime;
    race.finishOrder.push(kart);
    if (kart.isPlayer) race.playerFinished();
  }
};

TW.updatePlaces = function updatePlaces(race) {
  var sorted = race.karts.slice().sort(function (a, b) {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach(function (kart, i) {
    if (kart.isPlayer && race.state === 'racing' && kart.place !== i + 1 && race.raceTime > 2) {
      race.placeFlash = { place: i + 1, until: race.time + 1.6,
        gained: i + 1 < kart.place };
    }
    kart.place = i + 1;
  });
  race.standings = sorted;
};

TW.checkPickups = function checkPickups(race, kart, dt) {
  if (kart.itemRoll > 0) kart.itemRoll -= dt;
  race.crates.forEach(function (crate) {
    if (crate.taken > 0) return;
    if (!kart.item && kart.itemRoll <= 0 &&
        Math.hypot(kart.x - crate.x, kart.y - crate.y) < 40) {
      crate.taken = 6;
      kart.item = TW.rollItem(kart.place);
      kart.itemRoll = 0.85; // the slot machine spin before it settles
      race.burst(crate.x, crate.y, '#ffb703', 12);
      if (kart.isPlayer) race.toast(kart, 'ITEM CRATE!');
    }
  });
  race.boostPads.forEach(function (pad) {
    if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 46 && kart.boostTime < 0.75) {
      kart.boostTime = 0.95;
      race.burst(kart.x, kart.y, '#51cf66', 8);
    }
  });
};

TW.ordinal = function ordinal(n) {
  return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
};

TW.formatTime = function formatTime(seconds) {
  var m = Math.floor(seconds / 60);
  var s = seconds - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
};
