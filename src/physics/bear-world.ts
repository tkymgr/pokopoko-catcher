import * as pc from 'playcanvas';
import { createFingerCollider } from './finger.ts';

export type Pose = { x: number; y: number; angle: number };
export const BEAR_SHAPES = [
  { x: 0, y: -.35, w: .55, h: .38 },
  { x: 0, y: .25, w: .66, h: .42 },
  { x: 0, y: .8, w: .4, h: .16 },
] as const;

// Only PlayCanvas's public components own bodies, compound shapes and hinge motors.
// The prize remains a dynamic root entity for its entire lifetime.
export class BearWorld {
  private root = new pc.Entity('physics-experiment');
  private carrier: pc.Entity;
  private bear: pc.Entity;
  private fingers: pc.Entity[] = [];
  private hinges: pc.Entity[] = [];
  private targetX = 3.6;
  private targetY = 4.5;
  private closed = false;
  contacts = 0;

  constructor(app: pc.AppBase, initial: { y?: number; angle?: number } = {}) {
    app.root.addChild(this.root);
    app.systems.rigidbody!.gravity.set(0, -9.81, 0);
    app.systems.rigidbody!.fixedTimeStep = 1 / 60;
    app.systems.rigidbody!.maxSubSteps = 4;
    this.box('floor', 0, -.15, 5, .15, 'static');
    this.box('left-wall', -5, 3, .15, 3, 'static');
    this.box('right-wall', 5, 3, .15, 3, 'static');
    this.bear = new pc.Entity('bear');
    this.bear.setPosition(0, initial.y ?? .76, 0);
    this.bear.setEulerAngles(0, 0, initial.angle ?? 0);
    this.root.addChild(this.bear);
    this.bear.addComponent('collision', { type: 'compound' });
    for (const s of BEAR_SHAPES) {
      const part = new pc.Entity('bear-shape');
      this.bear.addChild(part);
      part.setLocalPosition(s.x, s.y, 0);
      part.addComponent('collision', { type: 'box', halfExtents: new pc.Vec3(s.w, s.h, .25) });
    }
    this.rigidbody(this.bear, 'dynamic', .65);
    this.carrier = this.box('carrier', 3.6, 4.5, .7, .12, 'kinematic');
    for (const side of [-1, 1]) {
      const finger = createFingerCollider(this.root,3.6+side*.88,3.85,side);
      this.rigidbody(finger,'dynamic',.15);
      this.fingers.push(finger);
      finger.collision!.on('contact', (event: pc.ContactResult) => {
        if (event.other === this.bear) this.contacts++;
      });
      const hinge = new pc.Entity('finger-hinge');
      this.root.addChild(hinge);
      hinge.setPosition(3.6 + side * .88, 4.5, 0);
      hinge.setEulerAngles(0, -90, 0); // local X -> world Z
      hinge.addComponent('joint', {
        type: pc.JOINTTYPE_HINGE, entityA: finger, entityB: this.carrier,
        enableLimits: true, limits: new pc.Vec2(side < 0 ? -20 : -35, side < 0 ? 35 : 20),
        motorSpeed: side < 0 ? -37 : 37, maxMotorForce: 10.8,
      });
      this.hinges.push(hinge);
    }
  }

  private rigidbody(e: pc.Entity, type: 'static' | 'dynamic' | 'kinematic', mass: number) {
    e.addComponent('rigidbody', {
      type, mass, friction: .85, restitution: 0, linearDamping: .08, angularDamping: .2,
      linearFactor: new pc.Vec3(1, 1, 0), angularFactor: new pc.Vec3(0, 0, 1),
    });
  }
  private box(name: string, x: number, y: number, w: number, h: number, type: 'static' | 'dynamic' | 'kinematic', mass = 0) {
    const e = new pc.Entity(name);
    e.setPosition(x, y, 0);
    this.root.addChild(e);
    e.addComponent('collision', { type: 'box', halfExtents: new pc.Vec3(w, h, .25) });
    this.rigidbody(e, type, mass);
    return e;
  }
  aim(x: number) { if (Number.isFinite(x)) this.targetX = pc.math.clamp(x, -3.7, 3.7); }
  lower(shallow = false) { this.targetY = shallow ? 2.85 : 2.05; }
  lift() { this.targetY = 4.5; }
  grip(closed: boolean) {
    this.closed = closed;
    this.hinges.forEach((e, i) => { e.joint!.motorSpeed = (i === 0 ? 1 : -1) * (this.closed ? 37 : -37); });
    this.fingers.forEach(e => e.rigidbody!.activate());
  }
  setMotorForce(force: number) {
    if (!Number.isFinite(force)) return;
    this.hinges.forEach(e => { e.joint!.maxMotorForce = pc.math.clamp(force, .2, 12); });
    this.fingers.forEach(e => e.rigidbody!.activate());
  }
  // Commands only the kinematic support; physics advances once in app.update().
  step(elapsed: number) {
    if (!Number.isFinite(elapsed) || elapsed <= 0) return;
    const dt = Math.min(elapsed, .05);
    const p = this.carrier.getPosition();
    const move = (v: number, t: number) => v + pc.math.clamp(t - v, -.65 * dt, .65 * dt);
    this.carrier.setPosition(move(p.x, this.targetX), move(p.y, this.targetY), 0);
    this.fingers.forEach(e => e.rigidbody!.activate());
  }
  private pose(e: pc.Entity): Pose {
    const p = e.getPosition();
    return { x: p.x, y: p.y, angle: e.getEulerAngles().z };
  }
  snapshot() { return { bear: this.pose(this.bear), fingers: this.fingers.map(e => this.pose(e)), carrier: this.pose(this.carrier), contacts: this.contacts }; }
  dispose() {
    this.hinges.forEach(e => e.destroy());
    this.root.destroy();
  }
}
