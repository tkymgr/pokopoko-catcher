import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, aimAt, createGame, createProgress, getAimTarget, getClawPose, getGripWarning, grab, isReady, moveClaw, nextRound, TOYS, WORLD } from '../src/game/game.ts';
import type { GameState, ToyKind } from '../src/game/types.ts';

function until(state: GameState, condition: (current: GameState) => boolean, fps = 60): GameState {
  let current = state;
  for (let frame = 0; frame < fps * 60; frame++) {
    if (condition(current)) return current;
    current = advance(current, 1 / fps);
  }
  throw new Error('Simulation stalled in ' + current.phase);
}
const finish = (state: GameState, fps = 60) => until(state, current => !!current.result, fps);
const closeTo = (actual: number, expected: number, tolerance = 0.000001) => assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' differs from ' + expected);

function prepare(state: GameState, kind: ToyKind, roll = 0.99, offset = 0): GameState {
  let current = state.result ? nextRound(state) : state;
  if (current.phase === 'returning') current = until(current, s => s.phase === 'idle');
  const target = current.toys.find(toy => toy.kind === kind);
  assert.ok(target, 'Expected ' + kind + ' on the board');
  return grab(aimAt(current, target.x + offset), () => roll);
}
function assisted(): GameState {
  const progress = createProgress(); progress.settings.assist = true; return createGame(progress);
}

test('the claw starts above the chute and manual movement is slower, bounded and immutable', () => {
  const initial = createGame();
  assert.equal(initial.claw.x, WORLD.holeCenter);
  assert.equal(initial.aimX, WORLD.holeCenter);
  assert.equal(initial.claw.y, WORLD.homeY);
  assert.equal(getAimTarget(initial), null);
  let moved = moveClaw(initial, -1, 0.1);
  assert.equal(moved.claw.x, WORLD.holeCenter - 15);
  for (let i = 0; i < 80; i++) moved = moveClaw(moved, -1, 0.1);
  assert.equal(moved.claw.x, WORLD.minX);
  assert.equal(initial.claw.x, WORLD.holeCenter);
  for (let i = 0; i < 80; i++) moved = moveClaw(moved, 1, 0.1);
  assert.equal(moved.claw.x, WORLD.maxX);
  assert.equal(moveClaw(moved, NaN, 1), moved);
  assert.equal(moveClaw(moved, 1, -1), moved);
  const busy = grab(initial, () => 1);
  assert.equal(moveClaw(busy, 1, 0.1), busy);
});

test('normal aiming keeps the requested position and a queued grab samples once', () => {
  const initial = createGame();
  let state = aimAt(initial, 640);
  assert.equal(state.phase, 'aligning');
  assert.equal(state.aimX, 640);
  assert.equal(getAimTarget(state)?.kind, 'dragon');
  let samples = 0;
  state = grab(state, () => { samples++; return 0.99; });
  assert.equal(state.grabQueued, true);
  assert.equal(state.progress.attempts, 0);
  assert.equal(grab(state, () => { samples++; return 0; }), state);
  assert.equal(isReady(state), false);
  state = until(state, current => current.phase === 'descending');
  assert.equal(state.claw.x, 640);
  assert.equal(state.progress.attempts, 1);
  assert.equal(initial.progress.attempts, 0);
  assert.equal(samples, 1);
});

test('assist alone corrects a queued near miss before descent and prevents a weak-grip drop', () => {
  let state = aimAt(assisted(), 80);
  const target = getAimTarget(state)!;
  assert.equal(target.kind, 'rabbit');
  let samples = 0;
  state = grab(state, () => { samples++; return 0; });
  state = until(state, current => current.phase === 'aligning' && current.aimX === target.x);
  assert.ok(state.claw.x >= 80 && state.claw.x < target.x);
  assert.equal(state.progress.attempts, 0);
  assert.equal(state.grabQueued, true);
  state = until(state, current => current.phase === 'descending');
  assert.equal(state.claw.x, target.x);
  assert.equal(state.progress.attempts, 1);
  assert.equal(samples, 1);
  state = finish(state);
  assert.equal(state.result?.outcome, 'catch');
  assert.equal(state.progress.collection.rabbit, 1);
  assert.equal(state.progress.slips, 0);
});

test('descent, grip, lift and transport have deliberately slower physical timing', () => {
  let state = until(prepare(assisted(), 'rabbit'), current => current.phase === 'descending');
  const durations = new Map<string, number>();
  let maximumCarrySpeed = 0;
  for (let frame = 0; frame < 1800 && !state.result; frame++) {
    const phase = state.phase;
    const previousX = state.claw.x;
    durations.set(phase, (durations.get(phase) ?? 0) + 1 / 60);
    state = advance(state, 1 / 60);
    if (phase === 'carrying') maximumCarrySpeed = Math.max(maximumCarrySpeed, (state.claw.x - previousX) * 60);
  }
  assert.ok((durations.get('descending') ?? 0) >= 1.68);
  assert.ok((durations.get('closing') ?? 0) >= 0.63);
  assert.ok((durations.get('lifting') ?? 0) >= 1.78);
  assert.ok((durations.get('carrying') ?? 0) >= 8);
  assert.ok(maximumCarrySpeed <= 100.000001);
  assert.equal(state.result?.outcome, 'catch');
});

test('rendered claw, cable pivot and held prize share the same pendulum angle and sag', () => {
  let state = until(prepare(createGame(), 'bear', 0.99), current => current.phase === 'carrying');
  let peakSwing = 0;
  for (let frame = 0; frame < 180 && state.heldId; frame++) {
    const pose = getClawPose(state);
    const a = pose.angle * Math.PI / 180;
    const toy = state.toys.find(t => t.id === state.heldId)!;
    const reach = WORLD.holdOffset + state.gripSlip * 23;
    closeTo(pose.x + Math.sin(a) * WORLD.hangerLength, state.claw.x);
    closeTo(pose.y - Math.cos(a) * WORLD.hangerLength, state.claw.y - WORLD.hangerLength);
    closeTo(toy.x, pose.x + Math.cos(a) * state.gripOffset - Math.sin(a) * reach);
    closeTo(toy.y, pose.y + Math.sin(a) * state.gripOffset + Math.cos(a) * reach);
    closeTo(toy.rotation, pose.angle);
    peakSwing = Math.max(peakSwing, Math.abs(pose.angle));
    state = advance(state, 1 / 60);
  }
  assert.ok(peakSwing >= 8 && peakSwing <= 25);
});

test('the same contact strength survives gentle motion but visibly sags and falls with extra swing', () => {
  const carrying = until(prepare(createGame(), 'bear', 0.99), current => current.phase === 'carrying');
  const controlled: GameState = {
    ...carrying, phaseTime: 0, gripStrength: 1.25, gripSlip: 0,
    swingAngle: 0, swingVelocity: 0, carriageVelocityX: 0, carriageVelocityY: 0,
  };
  assert.equal(finish(controlled).result?.outcome, 'catch');
  let swinging: GameState = { ...controlled, swingAngle: 0.35, swingVelocity: 0.7 };
  let warningTime = 0; let visibleSag = false; let inheritedSpeed = 0;
  swinging = until(swinging, current => {
    if (current.heldId) {
      if (getGripWarning(current)) warningTime += 1 / 60;
      visibleSag ||= current.gripSlip > 0.5;
    }
    if (current.phase === 'falling') { inheritedSpeed = current.fallVelocityX; return true; }
    return false;
  });
  assert.equal(swinging.fallWasSlip, true);
  assert.ok(warningTime >= 0.5);
  assert.equal(visibleSag, true);
  assert.ok(Math.abs(inheritedSpeed) > 1);
  assert.equal(swinging.progress.catches, 0);
  assert.equal(getGripWarning(swinging), false);
  const fallingId = swinging.fallingId;
  const beforeX = swinging.toys.find(t => t.id === fallingId)!.x;
  const inFlight = advance(swinging, 1 / 60);
  assert.notEqual(inFlight.toys.find(t => t.id === fallingId)!.x, beforeX);
  const landed = finish(inFlight);
  assert.equal(landed.result?.outcome, 'slip');
  assert.equal(landed.progress.collection.bear, 0);
  assert.equal(landed.toys.find(t => t.id === fallingId)?.y, WORLD.restY);
});

test('first attempts and retries have no guaranteed hold; dropped prizes can be reacquired', () => {
  let state = finish(prepare(createGame(), 'bear', 0));
  assert.equal(state.result?.outcome, 'slip');
  assert.equal(state.progress.grabs, 1);
  assert.equal(state.progress.catches, 0);
  assert.equal(state.toys.length, 4);
  state = finish(prepare(state, 'bear', 0));
  assert.equal(state.result?.outcome, 'slip');
  assert.equal(state.progress.slips, 2);
  state = { ...state, progress: { ...state.progress, settings: { ...state.progress.settings, assist: true } } };
  state = finish(prepare(state, 'bear', 0));
  assert.equal(state.result?.outcome, 'catch');
  assert.equal(state.progress.collection.bear, 1);
  assert.equal(state.progress.slips, 2);
});

test('centered catch rates are moderate for every character and stable at 30 and 60 fps', () => {
  const rates: number[][] = [];
  for (const fps of [60, 30]) {
    const counts: number[] = [];
    for (const toy of TOYS) {
      let caught = 0;
      for (let roll = 0; roll < 100; roll++) {
        const result = finish(prepare(createGame(), toy.kind, roll / 100), fps);
        caught += Number(result.result?.outcome === 'catch');
        assert.ok(result.progress.catches <= 1);
      }
      assert.ok(caught >= 35 && caught <= 60, toy.kind + ': ' + caught + ' / 100');
      counts.push(caught);
    }
    const total = counts.reduce((sum, count) => sum + count, 0);
    assert.ok(total >= 160 && total <= 220, 'Centered total: ' + total + ' / 400');
    rates.push(counts);
  }
  assert.deepEqual(rates[0], rates[1]);
});

test('off-center contact is less secure than aiming at the center', () => {
  let centered = 0; let offCenter = 0;
  for (const toy of TOYS) {
    for (let roll = 0; roll < 20; roll++) {
      centered += Number(finish(prepare(createGame(), toy.kind, roll / 20)).result?.outcome === 'catch');
      offCenter += Number(finish(prepare(createGame(), toy.kind, roll / 20, -40)).result?.outcome === 'catch');
    }
  }
  assert.ok(centered > 0);
  assert.ok(offCenter < centered, offCenter + ' off-center vs ' + centered + ' centered');
});

test('a prize stays through the chute entrance and is credited once below the capture line', () => {
  const initial = assisted();
  let state = until(prepare(initial, 'bear', 0), current => current.phase === 'falling');
  assert.equal(state.progress.grabs, 1);
  assert.equal(state.progress.catches, 0);
  const fallingId = state.fallingId;
  state = {
    ...state, fallVelocity: 0, fallVelocityX: 0, fallEnteredChute: false,
    toys: state.toys.map(toy => toy.id === fallingId ? { ...toy, x: WORLD.holeCenter, y: WORLD.floorY - 1 } : toy),
  };
  state = advance(state, 1 / 60);
  assert.ok(state.toys.find(toy => toy.id === fallingId)!.y < WORLD.floorY);
  assert.equal(state.progress.catches, 0);
  state = advance(state, 0.05);
  assert.ok(state.toys.find(toy => toy.id === fallingId)!.y > WORLD.floorY);
  assert.equal(state.phase, 'falling');
  assert.equal(state.progress.catches, 0);
  assert.equal(state.result, null);
  assert.equal(state.toys.length, 4);
  state = {
    ...state, fallVelocity: 0,
    toys: state.toys.map(toy => toy.id === fallingId ? { ...toy, y: WORLD.chuteCaptureY - 1 } : toy),
  };
  state = advance(state, 1 / 60);
  assert.ok(state.toys.find(toy => toy.id === fallingId)!.y < WORLD.chuteCaptureY);
  assert.equal(state.progress.catches, 0);
  state = advance(state, 0.05);
  assert.equal(state.phase, 'success');
  assert.equal(state.progress.collection.bear, 1);
  assert.equal(state.toys.length, 3);
  for (let frame = 0; frame < 600; frame++) state = advance(state, 0.1);
  assert.equal(state.progress.catches, 1);
  assert.equal(state.progress.collection.bear, 1);
  assert.equal(initial.progress.catches, 0);
});

test('a fall outside the hole lands at its physical x without awarding or repositioning the toy', () => {
  let state = until(prepare(assisted(), 'bear'), current => current.phase === 'falling');
  const fallingId = state.fallingId;
  const landingX = WORLD.holeLeft - 20;
  state = {
    ...state, fallVelocityX: 0, fallEnteredChute: false,
    toys: state.toys.map(toy => toy.id === fallingId ? { ...toy, x: landingX } : toy),
  };
  const finished = finish(state);
  assert.equal(finished.phase, 'miss');
  assert.equal(finished.progress.catches, 0);
  assert.equal(finished.toys.length, 4);
  const landed = finished.toys.find(toy => toy.id === fallingId)!;
  assert.equal(landed.y, WORLD.restY);
  assert.equal(landed.x, landingX);
});

test('an empty grab returns automatically and ends only at home, with inputs locked in transit', () => {
  let state = until(grab(aimAt(createGame(), 80), () => 0), s => s.phase === 'returning');
  const previousX = state.claw.x;
  assert.equal(state.result, null);
  assert.equal(state.pendingResult?.outcome, 'empty');
  assert.equal(isReady(state), false);
  assert.equal(moveClaw(state, -1, .1), state);
  assert.equal(aimAt(state, 325), state);
  assert.equal(grab(state), state);
  assert.equal(nextRound(state), state);
  for (let frame = 0; frame < 60; frame++) state = advance(state, 1 / 60);
  assert.equal(state.phase, 'returning');
  assert.equal(state.result, null);
  assert.ok(state.claw.x > previousX && state.claw.x < WORLD.holeCenter);
  state = finish(state);
  assert.equal(state.phase, 'miss');
  assert.equal(state.claw.x, WORLD.holeCenter);
  assert.equal(state.claw.y, WORLD.homeY);
  assert.equal(state.pendingResult, null);
  assert.equal(state.result?.outcome, 'empty');
  assert.equal(state.targetId, null);
  state = until(nextRound(state), s => s.phase === 'idle');
  assert.equal(getAimTarget(state), null);
  assert.equal(isReady(state), true);
});

test('a slipped prize stays on the board while the empty claw returns before ending', () => {
  let state = until(prepare(createGame(), 'bear', 0), s => s.phase === 'returning');
  const toys = state.toys.map(t => ({ ...t }));
  assert.equal(state.pendingResult?.outcome, 'slip');
  assert.equal(state.result, null);
  assert.equal(isReady(state), false);
  state = finish(state);
  assert.equal(state.result?.outcome, 'slip');
  assert.equal(state.claw.x, WORLD.holeCenter);
  assert.equal(state.claw.y, WORLD.homeY);
  assert.deepEqual(state.toys, toys);
  assert.equal(state.progress.catches, 0);
});

test('enabling assist while a toy is sagging relieves the load and prevents detachment', () => {
  let state = until(prepare(createGame(), 'bear', 0.25), current => !!current.heldId && current.gripSlip > 0.5);
  assert.equal(getGripWarning(state), true);
  state = { ...state, progress: { ...state.progress, settings: { ...state.progress.settings, assist: true } } };
  assert.equal(getGripWarning(state), false);
  state = finish(state);
  assert.equal(state.result?.outcome, 'catch');
  assert.equal(state.progress.slips, 0);
});

test('all four characters remain collectible and a completed cabinet refills only on request', () => {
  let state = assisted();
  for (const toy of TOYS) {
    state = finish(prepare(state, toy.kind, 0));
    assert.equal(state.result?.kind, toy.kind);
    assert.equal(state.result?.outcome, 'catch');
  }
  assert.deepEqual(state.progress.collection, { ...createProgress().collection, rabbit: 1, bear: 1, sheep: 1, dragon: 1 });
  assert.equal(state.toys.length, 0);
  const next = nextRound(state);
  assert.equal(next.toys.length, 4);
  assert.equal(next.progress.catches, 4);
  assert.equal(next.phase, 'returning');
  assert.equal(new Set(next.toys.map(toy => toy.id)).size, 4);
});

test('long background gaps and invalid elapsed values do not skip a full attempt', () => {
  const state = grab(createGame(), () => 0.5);
  assert.equal(advance(state, NaN), state);
  assert.equal(advance(state, -1), state);
  assert.deepEqual(advance(state, 300), advance(state, 0.1));
  assert.equal(advance(state, 300).phase, 'descending');
  assert.equal(state.progress.catches, 0);
});
