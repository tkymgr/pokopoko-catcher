import type { GameState, Progress, Toy, ToyDefinition, ToyKind } from './types.ts';

export const WORLD = {
  width: 1000, floorY: 440, homeY: 105, restY: 382, holdOffset: 112, hangerLength: 24,
  holeLeft: 830, holeRight: 970, holeCenter: 900, chuteCaptureY: 512,
  minX: 80, maxX: 900, toyMinX: 70, toyMaxX: 760,
} as const;

export const MAX_COUNT = 1_000_000_000;
export const TOYS: readonly ToyDefinition[] = [
  { kind: 'rabbit', name: 'いちごうさぎ', description: 'いちごのぼうしが おきにいり。おみみをぴょこん！', color: '#efb6b5', asset: '/art/rabbit.png' },
  { kind: 'bear', name: 'ぷりんくま', description: 'おいしいプリンを つくるのが だいすき。', color: '#edc581', asset: '/art/bear.png' },
  { kind: 'sheep', name: 'くもひつじ', description: 'ふわふわのくもで いつも おひるね。', color: '#c7b1d8', asset: '/art/sheep.png' },
  { kind: 'dragon', name: 'ほしドラゴン', description: 'ほしのしっぽで きらきら ごあいさつ。', color: '#a9d9c2', asset: '/art/dragon.png' },
];

const GRAVITY = 760;
const PENDULUM_LENGTH = 230;
const BODY_HANGER = WORLD.hangerLength;
const MAX_SWING = 25 * Math.PI / 180;
const GRIP_SHAPE: Record<ToyKind, number> = { rabbit: 1, bear: 0.97, sheep: 1.04, dragon: 0.99 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const countUp = (value: number) => Math.min(MAX_COUNT, value + 1);
const smooth = (t: number) => { const v = clamp(t, 0, 1); return v * v * (3 - 2 * v); };
const stepTime = (dt: number) => Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0;
const approach = (value: number, target: number, distance: number) => value < target ? Math.min(target, value + distance) : Math.max(target, value - distance);

export function createProgress(): Progress {
  return {
    version: 1, collection: { rabbit: 0, bear: 0, sheep: 0, dragon: 0 },
    settings: { sound: true, assist: false },
    attempts: 0, grabs: 0, catches: 0, slips: 0, lastAttemptSlipped: false,
  };
}

function newToys(round: number): Toy[] {
  return TOYS.map((definition, index) => ({
    id: definition.kind + '-' + round, kind: definition.kind,
    x: 160 + index * 165, y: WORLD.restY, rotation: [-5, 4, -3, 6][index]!,
  }));
}

export function createGame(progress = createProgress()): GameState {
  return {
    phase: 'idle', claw: { x: WORLD.holeCenter, y: WORLD.homeY, open: 1 },
    toys: newToys(0), heldId: null, fallingId: null, targetId: null,
    phaseTime: 0, round: 0, result: null, pendingResult: null,
    progress: { ...progress, collection: { ...progress.collection }, settings: { ...progress.settings } },
    aimX: WORLD.holeCenter, grabQueued: false, randomRoll: 1,
    descendY: WORLD.restY - WORLD.holdOffset, carryStartX: WORLD.holeCenter,
    returnStartX: WORLD.holeCenter, returnStartY: WORLD.homeY,
    swingAngle: 0, swingVelocity: 0, carriageVelocityX: 0, carriageVelocityY: 0, manualMoved: false,
    gripStrength: 0, gripLoad: 0, gripSlip: 0, gripOffset: 0,
    heldVelocityX: 0, heldVelocityY: 0,
    fallVelocity: 0, fallVelocityX: 0, fallRotationVelocity: 0, fallWasSlip: false, fallEnteredChute: false,
  };
}

export function isReady(state: GameState): boolean {
  return (state.phase === 'idle' || state.phase === 'aligning') && !state.grabQueued;
}

/** Clockwise SVG degrees. The rendered claw and held toy share this exact pose. */
export function getClawPose(state: GameState): { x: number; y: number; angle: number } {
  return {
    x: state.claw.x - Math.sin(state.swingAngle) * BODY_HANGER,
    y: state.claw.y - (1 - Math.cos(state.swingAngle)) * BODY_HANGER,
    angle: state.swingAngle * 180 / Math.PI,
  };
}

export function getGripWarning(state: GameState): boolean {
  return !!state.heldId && !state.progress.settings.assist &&
    (state.gripSlip > 0.08 || state.gripLoad > state.gripStrength * (1 - state.gripSlip * 0.38) * 0.98);
}

export function getAimTarget(state: GameState): Toy | null {
  const x = state.phase === 'aligning' ? state.aimX : state.claw.x;
  const radius = state.progress.settings.assist ? 110 : 50;
  const nearest = [...state.toys].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  return nearest && Math.abs(nearest.x - x) <= radius ? nearest : null;
}

export function moveClaw(state: GameState, direction: number, dt: number): GameState {
  const seconds = stepTime(dt);
  if (!isReady(state) || !Number.isFinite(direction) || !seconds || !direction) return state;
  const x = clamp(state.claw.x + clamp(direction, -1, 1) * 150 * seconds, WORLD.minX, WORLD.maxX);
  const velocity = (x - state.claw.x) / seconds;
  const drive = state.progress.settings.assist ? 0.45 : 1;
  return {
    ...state, phase: 'idle', claw: { ...state.claw, x }, aimX: x, phaseTime: 0,
    swingVelocity: state.swingVelocity + drive * (velocity - state.carriageVelocityX) / PENDULUM_LENGTH * Math.cos(state.swingAngle),
    carriageVelocityX: velocity, manualMoved: true,
  };
}

export function aimAt(state: GameState, x: number): GameState {
  if (!isReady(state) || !Number.isFinite(x)) return state;
  const aimX = clamp(x, WORLD.minX, WORLD.maxX);
  return { ...state, phase: Math.abs(aimX - state.claw.x) < 0.01 ? 'idle' : 'aligning', aimX, phaseTime: 0 };
}

function beginDescent(state: GameState): GameState {
  const target = getAimTarget({ ...state, phase: 'idle' });
  if (state.progress.settings.assist && target && Math.abs(target.x - state.claw.x) > 0.01) {
    return { ...state, phase: 'aligning', aimX: target.x, phaseTime: 0, grabQueued: true };
  }
  return {
    ...state, phase: 'descending', phaseTime: 0, grabQueued: false,
    targetId: target?.id ?? null, heldId: null, fallingId: null, result: null,
    round: state.round + 1, gripStrength: 0, gripLoad: 0, gripSlip: 0, gripOffset: 0,
    fallVelocity: 0, fallVelocityX: 0, fallWasSlip: false, fallEnteredChute: false,
    descendY: (target?.y ?? WORLD.restY) - WORLD.holdOffset,
    claw: { ...state.claw, open: 1 },
    progress: { ...state.progress, attempts: countUp(state.progress.attempts) },
  };
}

/** The one sample varies contact strength, never a predetermined fall location. */
export function grab(state: GameState, random: () => number = Math.random): GameState {
  if (!isReady(state)) return state;
  const sample = random();
  const randomRoll = Number.isFinite(sample) ? clamp(sample, 0, 1) : 1;
  const next = { ...state, randomRoll };
  return state.phase === 'aligning' ? { ...next, grabQueued: true } : beginDescent(next);
}

/** Accelerate, cruise, brake: max speed is explicit, including short journeys. */
function travel(distance: number, time: number, speed: number): { distance: number; done: boolean } {
  if (distance < 0.001) return { distance, done: true };
  const acceleration = speed / 0.8;
  const ramp = Math.min(0.8, Math.sqrt(distance / acceleration));
  const peak = acceleration * ramp;
  const cruise = Math.max(0, (distance - acceleration * ramp * ramp) / peak);
  const duration = ramp * 2 + cruise;
  if (time >= duration) return { distance, done: true };
  if (time < ramp) return { distance: 0.5 * acceleration * time * time, done: false };
  if (time < ramp + cruise) return { distance: 0.5 * acceleration * ramp * ramp + peak * (time - ramp), done: false };
  return { distance: distance - 0.5 * acceleration * (duration - time) ** 2, done: false };
}

function swingStep(state: GameState, dt: number, velocityX: number, velocityY: number): { ax: number; ay: number } {
  const ax = (velocityX - state.carriageVelocityX) / dt;
  const ay = (velocityY - state.carriageVelocityY) / dt;
  const assist = state.progress.settings.assist;
  const damping = assist ? 1.8 : state.heldId ? 0.32 : 1.3;
  const effectiveGravity = clamp(GRAVITY - ay, 180, 1600);
  const acceleration = (assist ? 0.45 : 1) * ax / PENDULUM_LENGTH * Math.cos(state.swingAngle)
    - effectiveGravity / PENDULUM_LENGTH * Math.sin(state.swingAngle) - damping * state.swingVelocity;
  state.swingVelocity += acceleration * dt;
  state.swingAngle += state.swingVelocity * dt;
  if (Math.abs(state.swingAngle) > MAX_SWING) {
    state.swingAngle = clamp(state.swingAngle, -MAX_SWING, MAX_SWING);
    if (Math.sign(state.swingVelocity) === Math.sign(state.swingAngle)) state.swingVelocity *= -0.12;
  }
  state.carriageVelocityX = velocityX; state.carriageVelocityY = velocityY;
  return { ax, ay };
}

function syncHeld(state: GameState, dt: number, acquiring = false): void {
  const toy = state.toys.find(candidate => candidate.id === state.heldId);
  if (!toy) return;
  const pose = getClawPose(state);
  const sine = Math.sin(state.swingAngle); const cosine = Math.cos(state.swingAngle);
  const reach = WORLD.holdOffset + state.gripSlip * 23;
  const x = pose.x + cosine * state.gripOffset - sine * reach;
  const y = pose.y + sine * state.gripOffset + cosine * reach;
  state.heldVelocityX = acquiring ? state.carriageVelocityX : (x - toy.x) / dt;
  state.heldVelocityY = acquiring ? state.carriageVelocityY : (y - toy.y) / dt;
  toy.x = x; toy.y = y; toy.rotation = pose.angle;
}

function acquire(state: GameState, dt: number): void {
  const toy = state.toys.find(candidate => candidate.id === state.targetId);
  const pose = getClawPose(state);
  const contactX = pose.x - Math.sin(state.swingAngle) * WORLD.holdOffset;
  if (!toy || Math.abs(toy.x - contactX) > (state.progress.settings.assist ? 110 : 50)) return;
  state.heldId = toy.id;
  state.gripOffset = (toy.x - pose.x) * Math.cos(state.swingAngle) + (toy.y - pose.y) * Math.sin(state.swingAngle);
  const centered = 1 - 0.5 * Math.min(1, (Math.abs(state.gripOffset) / 50) ** 2);
  state.gripStrength = (0.97 + 0.65 * state.randomRoll) * GRIP_SHAPE[toy.kind] * centered;
  state.gripLoad = 1; state.gripSlip = 0;
  state.progress = { ...state.progress, grabs: countUp(state.progress.grabs) };
  syncHeld(state, dt, true);
}

function startFall(state: GameState, slipped: boolean): void {
  state.fallingId = state.heldId; state.heldId = null;
  state.phase = 'falling'; state.phaseTime = 0;
  state.fallVelocity = clamp(state.heldVelocityY, -180, 180) + (slipped ? 12 : 18);
  state.fallVelocityX = clamp(state.heldVelocityX, -120, 120);
  state.fallRotationVelocity = clamp(state.swingVelocity * 180 / Math.PI, -100, 100);
  state.fallWasSlip = slipped; state.fallEnteredChute = false; state.claw.open = 1;
  if (slipped) state.progress = { ...state.progress, slips: countUp(state.progress.slips), lastAttemptSlipped: true };
}

function gripStep(state: GameState, dt: number, ax: number, ay: number): void {
  if (!state.heldId) return;
  state.gripLoad = Math.max(0.3, 1 - ay / GRAVITY) + Math.abs(Math.sin(state.swingAngle)) * 0.8
    + state.swingVelocity ** 2 * PENDULUM_LENGTH / GRAVITY * 0.5 + Math.abs(ax) / GRAVITY * 0.35;
  if (state.progress.settings.assist) state.gripSlip = Math.max(0, state.gripSlip - dt * 2);
  else {
    const capacity = state.gripStrength * (1 - state.gripSlip * 0.38);
    const overload = state.gripLoad - capacity;
    state.gripSlip = clamp(state.gripSlip + dt * (overload > 0 ? Math.min(0.9, overload * 2.6) : -0.04), 0, 1);
  }
  state.claw.open = 0.14 + state.gripSlip * 0.22;
}

function returnAfterFailure(state: GameState, outcome: 'slip' | 'empty', kind: ToyKind | null): void {
  state.phase = 'returning'; state.phaseTime = 0;
  state.pendingResult = { outcome, kind, round: state.round };
  state.result = null; state.fallingId = null; state.heldId = null;
  state.returnStartX = state.claw.x; state.returnStartY = state.claw.y;
  state.aimX = WORLD.holeCenter; state.targetId = null; state.grabQueued = false;
  state.claw.open = 1;
}

function finishFall(state: GameState, dt: number): void {
  const toy = state.toys.find(candidate => candidate.id === state.fallingId);
  if (!toy) {
    returnAfterFailure(state, 'empty', null); return;
  }
  const oldY = toy.y;
  state.fallVelocity += dt * GRAVITY;
  state.fallVelocityX *= Math.exp(-0.9 * dt);
  toy.x += state.fallVelocityX * dt; toy.y += state.fallVelocity * dt;
  toy.rotation += dt * state.fallRotationVelocity;
  if (toy.x < WORLD.toyMinX) { toy.x = WORLD.toyMinX; state.fallVelocityX = Math.abs(state.fallVelocityX) * 0.2; }
  if (toy.x > WORLD.holeRight - 8) { toy.x = WORLD.holeRight - 8; state.fallVelocityX = -Math.abs(state.fallVelocityX) * 0.2; }
  let inHole = toy.x >= WORLD.holeLeft && toy.x <= WORLD.holeRight;
  if (inHole && toy.y >= WORLD.floorY) state.fallEnteredChute = true;
  if (state.fallEnteredChute) {
    toy.x = clamp(toy.x, WORLD.holeLeft + 8, WORLD.holeRight - 8); inHole = true;
  }
  if (inHole && oldY < WORLD.chuteCaptureY && toy.y >= WORLD.chuteCaptureY) {
    const atCap = state.progress.catches >= MAX_COUNT;
    state.progress = {
      ...state.progress,
      collection: { ...state.progress.collection, [toy.kind]: atCap ? state.progress.collection[toy.kind] : countUp(state.progress.collection[toy.kind]) },
      catches: countUp(state.progress.catches), lastAttemptSlipped: false,
    };
    state.toys = state.toys.filter(candidate => candidate.id !== toy.id);
    state.phase = 'success'; state.phaseTime = 0; state.fallingId = null;
    state.result = { outcome: 'catch', kind: toy.kind, round: state.round };
  } else if (!inHole && toy.y >= WORLD.restY) {
    // Keep the physical landing position. Full toy-to-toy collisions belong to the engine version.
    toy.y = WORLD.restY;
    toy.rotation = clamp(toy.rotation, -18, 18);
    returnAfterFailure(state, 'slip', toy.kind);
  }
}

function substep(state: GameState, dt: number, manualVelocity: number): void {
  const phase = state.phase;
  const oldX = state.claw.x; const oldY = state.claw.y;
  state.phaseTime += dt;
  let acquireNow = false; let releaseNow = false;
  if (phase === 'aligning') {
    state.claw.x = approach(state.claw.x, state.aimX, dt * 180);
    if (Math.abs(state.claw.x - state.aimX) < 0.01) {
      state.phase = 'idle'; state.phaseTime = 0;
      if (state.grabQueued) Object.assign(state, beginDescent(state));
    }
  } else if (phase === 'descending') {
    state.claw.y = WORLD.homeY + (state.descendY - WORLD.homeY) * smooth(state.phaseTime / 1.7);
    if (state.phaseTime >= 1.7) { state.phase = 'closing'; state.phaseTime = 0; state.claw.y = state.descendY; }
  } else if (phase === 'closing') {
    state.claw.open = 1 - smooth(state.phaseTime / 0.65) * 0.86;
    if (state.phaseTime >= 0.65) { acquireNow = true; state.phase = 'lifting'; state.phaseTime = 0; }
  } else if (phase === 'lifting') {
    state.claw.y = state.descendY + (WORLD.homeY - state.descendY) * smooth(state.phaseTime / 1.8);
    if (state.phaseTime >= 1.8) {
      state.claw.y = WORLD.homeY; state.phaseTime = 0;
      if (state.heldId) { state.phase = 'carrying'; state.carryStartX = state.claw.x; }
      else returnAfterFailure(state, 'empty', null);
    }
  } else if (phase === 'carrying') {
    const journey = travel(Math.abs(WORLD.holeCenter - state.carryStartX), state.phaseTime, 100);
    state.claw.x = state.carryStartX + Math.sign(WORLD.holeCenter - state.carryStartX) * journey.distance;
    if (journey.done) { state.claw.x = WORLD.holeCenter; state.phase = 'releasing'; state.phaseTime = 0; }
  } else if (phase === 'releasing') {
    state.claw.open = 0.14 + smooth(state.phaseTime / 0.65) * 0.86;
    if (state.phaseTime >= 0.65) releaseNow = true;
  } else if (phase === 'returning') {
    const journey = travel(Math.abs(WORLD.holeCenter - state.returnStartX), state.phaseTime, 110);
    state.claw.x = state.returnStartX + Math.sign(WORLD.holeCenter - state.returnStartX) * journey.distance;
    state.claw.y = approach(state.claw.y, WORLD.homeY, dt * 90);
    if (journey.done && state.claw.y === WORLD.homeY) { state.phase = state.pendingResult ? 'miss' : 'idle'; state.result = state.pendingResult; state.pendingResult = null; state.phaseTime = 0; state.claw.x = WORLD.holeCenter; }
  }
  const velocityX = phase === 'idle' ? manualVelocity : (state.claw.x - oldX) / dt;
  const { ax, ay } = swingStep(state, dt, velocityX, (state.claw.y - oldY) / dt);
  if (acquireNow) acquire(state, dt);
  else if (state.heldId) {
    if (phase === 'lifting' || phase === 'carrying') gripStep(state, dt, ax, ay);
    syncHeld(state, dt);
  }
  if (state.heldId && state.gripSlip >= 1 && !state.progress.settings.assist) startFall(state, true);
  else if (releaseNow && state.heldId) startFall(state, false);
  if (phase === 'falling') finishFall(state, dt);
}

/**
 * A simple pendulum/contact-load model, not a rigid-body collision engine.
 * Fixed substeps keep grip strain consistent at 30/60 fps. Long gaps are capped.
 * Only a toy sinking below the chute capture line can award collection progress.
 */
export function advance(state: GameState, dt: number): GameState {
  const seconds = stepTime(dt);
  if (!seconds) return state;
  if ((state.phase === 'idle' || state.phase === 'success' || state.phase === 'miss') &&
      !state.manualMoved && Math.abs(state.swingAngle) < 0.00001 && Math.abs(state.swingVelocity) < 0.00001 &&
      !state.carriageVelocityX && !state.carriageVelocityY) return state;
  const next: GameState = { ...state, claw: { ...state.claw }, toys: state.toys.map(toy => ({ ...toy })) };
  const manualVelocity = next.manualMoved ? next.carriageVelocityX : 0;
  let remaining = seconds;
  while (remaining > 0.0000001) {
    const step = Math.min(1 / 120, remaining);
    substep(next, step, manualVelocity);
    remaining -= step;
  }
  next.manualMoved = false;
  return next;
}

/** A new round always returns to the chute; it never aims at the next prize. */
export function nextRound(state: GameState): GameState {
  if (state.phase !== 'success' && state.phase !== 'miss') return state;
  return {
    ...state, phase: 'returning', phaseTime: 0, result: null, pendingResult: null,
    claw: { ...state.claw, open: 1 }, toys: state.toys.length ? state.toys.map(toy => ({ ...toy })) : newToys(state.round),
    heldId: null, fallingId: null, targetId: null, grabQueued: false,
    aimX: WORLD.holeCenter, returnStartX: state.claw.x, returnStartY: state.claw.y,
    gripStrength: 0, gripLoad: 0, gripSlip: 0, gripOffset: 0,
    fallVelocity: 0, fallVelocityX: 0, fallWasSlip: false, fallEnteredChute: false, manualMoved: false,
  };
}
