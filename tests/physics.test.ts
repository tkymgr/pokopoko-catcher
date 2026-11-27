import test from 'node:test';
import assert from 'node:assert/strict';
import * as pc from 'playcanvas';
import Ammo from 'sync-ammo/dist/ammo.module.js';
import { BearWorld } from '../src/physics/bear-world.ts';

Object.assign(globalThis, { Ammo });

function experiment(fps: number, offset = 0, shallow = false, drop = false, weak = false) {
  const canvas = { width: 1, height: 1, id: 'physics-test', addEventListener() {}, removeEventListener() {} } as unknown as HTMLCanvasElement;
  const app = new pc.AppBase(canvas);
  const options = new pc.AppOptions();
  options.graphicsDevice = new pc.NullGraphicsDevice(canvas);
  options.componentSystems = [pc.CollisionComponentSystem, pc.RigidBodyComponentSystem, pc.JointComponentSystem];
  app.init(options);
  app.systems.rigidbody!.onLibraryLoaded();
  const sim = new BearWorld(app, drop ? { y: 3, angle: 65 } : {});
  const wait = (seconds: number) => {
    for (let i = 0; i < seconds * fps; i++) { sim.step(1 / fps); app.update(1 / fps); }
  };
  try {
    if(drop) { wait(6); const dropped=sim.snapshot(); wait(3); return {lifted:dropped,dropped,retry:sim.snapshot()}; }
    wait(2); sim.aim(offset); wait(6); sim.lower(shallow); wait(5); sim.grip(true); wait(2);
    sim.lift(); wait(5);
    const lifted = sim.snapshot();
    if(weak) { sim.setMotorForce(.3); wait(4); return {lifted,dropped:sim.snapshot(),retry:sim.snapshot()}; }
    sim.grip(false); wait(3);
    const dropped = sim.snapshot();
    // Retry the same body, without reset/teleport or reparenting.
    sim.aim(dropped.bear.x); wait(6); sim.lower(); wait(5); sim.grip(true); wait(2); sim.lift(); wait(5);
    return { lifted, dropped, retry: sim.snapshot() };
  } finally { sim.dispose(); app.destroy(); }
}

test('real compound contacts lift a dynamic bear and opening the motor fingers drops it at 30/60/120Hz', () => {
  for (const fps of [30, 60, 120]) {
    const s = experiment(fps);
    assert.ok(s.lifted.contacts > 0, `${fps}Hz: actual finger contacts`);
    assert.ok(s.lifted.bear.y > 2.5, `${fps}Hz: lift ${s.lifted.bear.y}`);
    assert.ok(s.dropped.bear.y < 1, `${fps}Hz: drop ${s.dropped.bear.y}`);
    assert.ok(s.retry.bear.y > 2.5, `${fps}Hz: retry ${s.retry.bear.y}`);
    for (const p of [...s.lifted.fingers, s.lifted.bear]) assert.ok(Number.isFinite(p.x + p.y + p.angle));
  }
});

test('off-center grabs fail and shallow hooks change the supported pose without a probability draw', () => {
  for (const args of [[60, 1.1, false], [60, 0, true]] as const) {
    const s = experiment(args[0], args[1], args[2]);
    assert.ok(s.lifted.bear.y < (args[2]?2.6:1.2), `contact depth should change the lifted pose: ${s.lifted.bear.y}`);
  }
});

test('a tilted free fall settles sideways through floor contacts and stays sideways', () => {
  for (const fps of [30, 60, 120]) {
    const trial = experiment(fps, 0, false, true);
    const s=trial.dropped.bear;
    assert.ok(Math.abs(s.angle-trial.retry.bear.angle)<1);
    assert.ok(Math.abs(s.angle) > 45);
    assert.ok(s.y < 1.2);
  }
});

test('finite weak motor torque lets the lifted bear slip without commanding a release', () => {
  const trial=experiment(60,0,false,false,true);
  assert.ok(trial.lifted.bear.y>2.5);
  assert.ok(trial.dropped.bear.y<1.2);
});
