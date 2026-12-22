// rival-ai.js — stallholder rivals who chase the racing line, drift the
// hairpins, take the bridge now and then, and spend their items.
'use strict';
var TW = window.TW;

TW.rivalInput = function rivalInput(race, kart, dt) {
  var lookAhead = 16 + Math.max(0, kart.speed) * 0.055;
  // Lane wanders gently so the pack spreads instead of queueing.
  var laneWave = Math.sin(race.raceTime * 0.35 + kart.id * 1.7) * 34;
  var targetLane = Math.max(-58, Math.min(58, kart.aiLane * 0.55 + laneWave));

  // One rival in three tries the plank bridge when it comes round.
  var target;
  var nearBridgeMouth = Math.hypot(kart.x - TW.SHORTCUT.ax, kart.y - TW.SHORTCUT.ay) < 330;
  var onBridge = TW.shortcutDistance(kart.x, kart.y) < 120;
  if ((kart.id % 3 === 1) && (nearBridgeMouth || onBridge) && kart.progress % TW.sampleCount > 0) {
    var bridgeAngle = Math.atan2(TW.SHORTCUT.by - TW.SHORTCUT.ay, TW.SHORTCUT.bx - TW.SHORTCUT.ax);
    var headingToBridge = Math.abs(TW.wrapAngle(bridgeAngle - kart.angle)) < 1.5;
    if (headingToBridge || onBridge) {
      target = { x: TW.SHORTCUT.bx, y: TW.SHORTCUT.by };
      if (onBridge && Math.hypot(kart.x - TW.SHORTCUT.bx, kart.y - TW.SHORTCUT.by) < 130) {
        target = TW.pointAt(kart.sampleIndex + lookAhead, targetLane);
      }
    }
  }
  if (!target) target = TW.pointAt(kart.sampleIndex + lookAhead, targetLane);

  var want = Math.atan2(target.y - kart.y, target.x - kart.x);
  var err = TW.wrapAngle(want - kart.angle);
  var steer = Math.max(-1, Math.min(1, err * 2.4));

  var aheadCurve = TW.sampleAt(kart.sampleIndex + 22).curve;
  var cornerSpeed = 405 - Math.min(215, aheadCurve * 330);
  // Gentle rubber-banding keeps the pack honest but beatable.
  var gapToPlayer = kart.progress - race.karts[0].progress;
  var pace = kart.aiSkill + (gapToPlayer < -60 ? 0.045 : gapToPlayer > 60 ? -0.04 : 0);
  var throttle = kart.speed < cornerSpeed * pace ? 1 : (kart.speed > cornerSpeed * pace + 55 ? -0.55 : 0.25);
  if (Math.abs(err) > 1.9) throttle = -0.4; // spun round: reverse out

  var drift = Math.abs(err) > 0.42 && kart.speed > 240 && aheadCurve > 0.32;

  // Spend items with a little theatre delay.
  kart.aiItemTimer -= dt;
  if (kart.item && kart.itemRoll <= 0 && kart.aiItemTimer <= 0) {
    var useNow = kart.item === 'flare' || kart.item === 'shield' ||
      (kart.item === 'gull' && kart.place > 1) ||
      (kart.item === 'melon' && Math.abs(err) < 0.3) ||
      (kart.item === 'ink' && kart.place < 8);
    if (useNow) TW.useItem(race, kart);
    kart.aiItemTimer = 2.5 + Math.random() * 4;
  }
  return { throttle: throttle, steer: steer, drift: drift };
};
