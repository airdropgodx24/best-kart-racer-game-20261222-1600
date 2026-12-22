// track-layout.js — the flooded harbour circuit: a closed stone-quay loop
// over dawn water, a plank-bridge shortcut, boost pads and item-crate rows.
'use strict';
var TW = window.TW = window.TW || {};

TW.TRACK_WIDTH = 178;
TW.TOTAL_LAPS = 3;

// Control points of the harbour loop, driven counter-clockwise from the
// start straight along the south quay.
TW.CONTROL_POINTS = [
  [-880, 560], [-320, 640], [330, 620], [820, 470], [1040, 110],
  [860, -270], [1040, -620], [640, -880], [110, -740], [-260, -950],
  [-780, -790], [-1060, -410], [-800, -50], [-1080, 300]
];

// The shortcut: a wobbling plank bridge cutting the north-east hairpin.
// Slower to enter than it looks, faster than the long way round.
TW.SHORTCUT = { ax: 905, ay: -330, bx: 700, by: -815, halfWidth: 62 };

function catmull(p0, p1, p2, p3, t) {
  var t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
  ];
}

// Sample the loop into evenly walked centreline points with headings.
TW.buildTrack = function buildTrack() {
  var pts = TW.CONTROL_POINTS, n = pts.length, per = 30, samples = [];
  for (var i = 0; i < n; i++) {
    var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (var j = 0; j < per; j++) {
      var q = catmull(p0, p1, p2, p3, j / per);
      samples.push({ x: q[0], y: q[1], angle: 0, curve: 0 });
    }
  }
  var m = samples.length;
  for (var k = 0; k < m; k++) {
    var a = samples[(k - 2 + m) % m], b = samples[(k + 2) % m];
    samples[k].angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  for (var s = 0; s < m; s++) {
    var d = samples[(s + 6) % m].angle - samples[(s - 6 + m) % m].angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    samples[s].curve = Math.abs(d);
  }
  TW.samples = samples;
  TW.sampleCount = m;
  // The start line sits on the south straight, sample 0 facing east.
  TW.startIndex = 42;
  return samples;
};

TW.sampleAt = function sampleAt(index) {
  var m = TW.sampleCount;
  return TW.samples[((Math.round(index) % m) + m) % m];
};

// Point at a centreline index, pushed sideways by `lane` pixels.
TW.pointAt = function pointAt(index, lane) {
  var s = TW.sampleAt(index);
  return {
    x: s.x - Math.sin(s.angle) * lane,
    y: s.y + Math.cos(s.angle) * lane,
    angle: s.angle
  };
};

// Distance from a point to the shortcut bridge centreline.
TW.shortcutDistance = function shortcutDistance(x, y) {
  var s = TW.SHORTCUT;
  var dx = s.bx - s.ax, dy = s.by - s.ay;
  var len2 = dx * dx + dy * dy;
  var t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (y - s.ay) * dy) / len2));
  var px = s.ax + dx * t, py = s.ay + dy * t;
  return Math.hypot(x - px, y - py);
};

// Where the bridge joins the loop, in centreline samples. Progress along
// the bridge maps linearly between these, so the shortcut saves time on
// the clock, never samples on the lap counter.
TW.SHORTCUT.entryIndex = 156;
TW.SHORTCUT.exitIndex = 205;
TW.bridgeSampleIndex = function bridgeSampleIndex(x, y) {
  var s = TW.SHORTCUT;
  var dx = s.bx - s.ax, dy = s.by - s.ay;
  var t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy)));
  return Math.round(s.entryIndex + t * (s.exitIndex - s.entryIndex));
};

// Nearest centreline sample near a kart's last known index (local search,
// so a kart on the bridge never teleports its progress across the loop).
TW.nearestSample = function nearestSample(x, y, nearIndex) {
  var m = TW.sampleCount, best = nearIndex, bestD = Infinity;
  for (var off = -46; off <= 46; off++) {
    var idx = ((nearIndex + off) % m + m) % m;
    var s = TW.samples[idx];
    var d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) { bestD = d; best = idx; }
  }
  return { index: best, distance: Math.sqrt(bestD) };
};

// Is this point on stone (road or bridge) rather than in the harbour?
TW.onStone = function onStone(x, y, nearIndex) {
  if (TW.shortcutDistance(x, y) < TW.SHORTCUT.halfWidth) return true;
  return TW.nearestSample(x, y, nearIndex).distance < TW.TRACK_WIDTH / 2;
};

// Boost pads: chevron plates on the racing line and down the bridge.
TW.BOOST_PADS = [
  { frac: 0.06, lane: -30 }, { frac: 0.30, lane: 34 }, { frac: 0.52, lane: -36 },
  { frac: 0.74, lane: 30 }, { frac: 0.92, lane: 0 }
];
TW.boostPadPositions = function boostPadPositions() {
  var out = TW.BOOST_PADS.map(function (p) {
    var q = TW.pointAt(TW.startIndex + p.frac * TW.sampleCount, p.lane);
    return { x: q.x, y: q.y, angle: q.angle };
  });
  var s = TW.SHORTCUT;
  [0.3, 0.55, 0.8].forEach(function (t) {
    out.push({
      x: s.ax + (s.bx - s.ax) * t, y: s.ay + (s.by - s.ay) * t,
      angle: Math.atan2(s.by - s.ay, s.bx - s.ax)
    });
  });
  return out;
};

// Item-crate rows: four floating lantern crates across the road.
TW.CRATE_ROWS = [0.05, 0.40, 0.64, 0.86];
TW.cratePositions = function cratePositions() {
  var out = [];
  TW.CRATE_ROWS.forEach(function (frac, row) {
    [-58, -20, 20, 58].forEach(function (lane, col) {
      var q = TW.pointAt(TW.startIndex + frac * TW.sampleCount, lane);
      out.push({ x: q.x, y: q.y, row: row, col: col, taken: 0, bob: (row * 4 + col) * 0.7 });
    });
  });
  return out;
};
