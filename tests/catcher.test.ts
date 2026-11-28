import test from 'node:test';
import assert from 'node:assert/strict';
import * as pc from 'playcanvas';
import Ammo from 'sync-ammo/dist/ammo.module.js';
import { CatcherWorld } from '../src/physics/catcher-world.ts';
import { PhysicsRound } from '../src/game/physics-round.ts';
import { CABINET, CHUTE_SCREEN } from '../src/physics/contracts.ts';
import { createProgress } from '../src/game/game.ts';
import { loadProgress, saveProgress } from '../src/game/storage.ts';
import type { Progress, StorageLike, ToyKind } from '../src/game/types.ts';

Object.assign(globalThis,{Ammo});
function setup(fps=60,kinds:ToyKind[]=['bear'],assist=false,saved?:Progress,layout:'pile'|'line'='line',pileSeed=1,gripRoll=.5) {
  const canvas={width:1,height:1,id:'catcher-test',addEventListener(){},removeEventListener(){}} as unknown as HTMLCanvasElement;
  const app=new pc.AppBase(canvas), options=new pc.AppOptions();
  options.graphicsDevice=new pc.NullGraphicsDevice(canvas);
  options.componentSystems=[pc.CollisionComponentSystem,pc.RigidBodyComponentSystem,pc.JointComponentSystem];
  app.init(options);app.systems.rigidbody!.onLibraryLoaded();
  const world=new CatcherWorld(app,kinds,layout,pileSeed),progress=saved??createProgress();if(!saved)progress.settings.assist=assist;
  const game=new PhysicsRound(world,progress,()=>gripRoll);
  app.on('update',(dt:number)=>{world.step(dt);game.tick(dt);});
  const wait=(seconds:number)=>{for(let n=0;n<seconds*fps;n++)app.update(1/fps);};
  const until=(condition:()=>boolean)=>{for(let n=0;n<fps*100;n++){if(condition())return;app.update(1/fps);}throw Error('stalled '+game.phase);};
  return {app,world,game,wait,until,dispose:()=>{world.dispose();app.destroy();}};
}

test('a strong contact-based round travels home with consistent award rules at 30/60/120Hz',()=>{
  let successes=0;
  for(const fps of [30,60,120]) {
    const run=setup(fps,['bear'],false,undefined,'line',1,0);
    try {
      run.wait(1);
      assert.ok(Math.abs(run.game.snapshot().claw.x-CHUTE_SCREEN.center)<.1);
      run.game.aimAt(325);run.game.grab();
      run.until(()=>!!run.game.result);
      const caught=run.game.snapshot().result?.outcome==='catch';
      successes+=Number(caught);
      assert.equal(run.game.progress.collection.bear,Number(caught));
      assert.equal(run.game.progress.catches,Number(caught));
      run.wait(2);
      assert.equal(run.game.progress.catches,Number(caught));
      assert.equal(run.world.snapshot().prizes.length,1-Number(caught));
      if(!caught)assert.ok(run.world.snapshot().prizes[0].y>-.6);
      assert.ok(Math.abs(run.world.snapshot().carrier.x-CABINET.homeX)<.02);
    } finally {run.dispose();}
  }
  assert.ok(successes>0,'at least one real passage should award a bear');
});

test('empty grabs return automatically, lock input and finish at home while prizes keep their physical poses',()=>{
  const run=setup(60,['bear'],false,undefined,'line',1,0);
  try {
    run.wait(1);run.game.aimAt(80);run.game.grab();
    run.until(()=>run.game.phase==='returning');
    assert.equal(run.game.result,null);
    assert.equal(run.game.ready(),false);
    const target=run.game.snapshot().aimX;
    run.game.aimAt(325);run.game.grab();run.game.nextRound();
    assert.equal(run.game.snapshot().aimX,target);
    assert.equal(run.game.progress.attempts,1);
    run.until(()=>!!run.game.result);
    assert.equal(run.game.snapshot().result?.outcome,'empty');
    assert.ok(Math.abs(run.world.snapshot().carrier.x-CABINET.homeX)<.02);
    assert.ok(Math.abs(run.world.snapshot().carrier.y-CABINET.homeY)<.02);
    const prize=run.world.snapshot().prizes[0];
    run.game.nextRound();run.until(()=>run.game.ready());
    assert.equal(run.world.snapshot().prizes[0].id,prize.id);
    assert.equal(run.game.progress.catches,0);
    run.game.aimAt(prize.x*70+500);run.game.grab();run.until(()=>!!run.game.result);
    assert.equal(run.game.snapshot().result?.outcome,'catch');
  } finally {run.dispose();}
});

test('normal tap coordinates stay raw; assist alone corrects a nearby queued grab using the same physics',()=>{
  for(const assist of [false,true]) {
    const run=setup(60,['bear'],assist);
    try {
      run.wait(1);run.game.aimAt(345);
      assert.equal(run.game.snapshot().aimX,345);
      run.game.grab();
      assert.equal(Math.round(run.game.snapshot().aimX),assist?325:345);
      run.until(()=>!!run.game.result);
      assert.ok(['catch','slip','empty'].includes(run.game.result!.outcome));
      assert.equal(run.game.progress.version,1);
    } finally {run.dispose();}
  }
});

test('four PNG characters remain physical prizes, and a finished miss leaves every unawarded prize on the board',()=>{
  for(const assist of [false,true])for(const kind of ['rabbit','bear','sheep','dragon'] as const) {
    const run=setup(60,['rabbit','bear','sheep','dragon'],assist);
    try {
      run.wait(1);
      const target=run.world.snapshot().prizes.find(p=>p.kind===kind)!;
      run.game.aimAt(target.x*70+500);run.game.grab();run.until(()=>!!run.game.result);run.wait(2);
      const prizes=run.world.snapshot().prizes;
      console.log('4-prize trial',assist?'assist':'normal',kind,run.game.result?.outcome);
      assert.equal(prizes.length+run.game.progress.catches,4);
      assert.ok(prizes.every(p=>p.y>-.5&&p.y<1.5),'uncaught prizes should remain on the board');
    }finally{run.dispose();}
  }
});

test('v1 progress survives a physical round and persists without any bodies or transient state',()=>{
  const saved=createProgress();saved.collection.rabbit=2;saved.collection.bear=4;saved.catches=6;saved.attempts=8;saved.grabs=7;
  const original=structuredClone(saved),run=setup(60,['bear'],false,saved);
  try {
    run.wait(1);run.game.aimAt(325);run.game.grab();run.until(()=>!!run.game.result);
    assert.deepEqual(saved,original);
    assert.equal(run.game.progress.collection.rabbit,2);
    assert.ok(run.game.progress.collection.bear>=4);
    assert.equal(run.game.progress.attempts,9);
    const slots=new Map<string,string>();
    const storage:StorageLike={getItem:key=>slots.get(key)??null,setItem:(key,value)=>{slots.set(key,value);},removeItem:key=>{slots.delete(key);}};
    assert.equal(saveProgress(run.game.progress,storage),true);
    assert.deepEqual(loadProgress(storage).progress,run.game.progress);
    assert.ok(slots.has('pokopoko-catcher.save.v1'));
    assert.equal(/rigidbody|phaseTime|claw|velocity|finger/.test([...slots.values()].join('')),false);
  }finally{run.dispose();}
});

test('the default pile settles with eight independently oriented bodies and no free awards at 30/60/120Hz',()=>{
  for(const fps of [30,60,120]) {
    const run=setup(fps,['rabbit','bear','sheep','dragon'],false,undefined,'pile');
    try {
      const initial=run.world.snapshot().prizes;
      assert.equal(initial.length,8);
      assert.equal(new Set(initial.map(p=>p.id)).size,8);
      for(const kind of ['rabbit','bear','sheep','dragon'])assert.equal(initial.filter(p=>p.kind===kind).length,2);
      run.wait(8);
      const settled=run.world.snapshot().prizes;
      console.log('pile',fps,'bodies',settled.length,'stacked',settled.filter(p=>p.bounds.bottom>.5).length);
      assert.equal(settled.length,8);
      assert.equal(run.game.progress.catches,0);
      assert.ok(settled.every(p=>Number.isFinite(p.x+p.y+p.angle)&&p.y>-.1&&p.bounds.right<CABINET.holeLeft));
      assert.ok(settled.some(p=>p.bounds.bottom>.5),'some prizes should rest on other prizes');
      assert.ok(settled.some(p=>Math.abs(p.angle)>60),'some prizes should stay sideways or upside down');
      assert.ok(settled.some((p,i)=>Math.abs(p.y-initial[i].y)>.03),'bodies settle through real contact');
      const before=run.world.snapshot().prizes;
      run.world.refill();
      assert.deepEqual(run.world.snapshot().prizes,before,'non-empty piles are never reset by a refill');
    }finally{run.dispose();}
  }
});

test('playing a piled board moves real stacked bodies and keeps the remaining pile for the retry',()=>{
  for(const assist of [false,true]) {
    const run=setup(60,['rabbit','bear','sheep','dragon'],assist,undefined,'pile');
    try {
      run.wait(8);
      const before=run.world.snapshot().prizes;
      const top=before.filter(p=>p.bounds.bottom>.5).sort((a,b)=>b.y-a.y)[0];
      run.game.aimAt(top.x*70+500);run.game.grab();
      run.until(()=>!!run.game.result);run.wait(2);
      const remaining=run.world.snapshot().prizes;
      console.log('pile-play',assist?'assist':'normal',run.game.result?.outcome,'catches',run.game.progress.catches,'remaining',remaining.length);
      assert.equal(remaining.length+run.game.progress.catches,8);
      assert.ok(remaining.every(p=>p.y>-.6&&Number.isFinite(p.angle)));
      assert.ok(Math.abs(run.world.snapshot().carrier.x-CABINET.homeX)<.02);
      const moved=before.some(p=>{
        const after=remaining.find(q=>q.id===p.id);
        return !after||Math.hypot(after.x-p.x,after.y-p.y)>.1||Math.abs(after.angle-p.angle)>10;
      });
      assert.ok(moved,'a play should act on the physical pile');
      const ids=remaining.map(p=>p.id);
      run.game.nextRound();run.until(()=>run.game.ready());
      assert.deepEqual(run.world.snapshot().prizes.map(p=>p.id),ids,'retry keeps the existing bodies');
      assert.equal(run.game.snapshot().aimX,CHUTE_SCREEN.center);
    }finally{run.dispose();}
  }
});

test('different random piles settle without an initial award or lost bodies',()=>{
  for(const seed of [1,2,3,5,8,13,21,34]) {
    const run=setup(60,['rabbit','bear','sheep','dragon'],false,undefined,'pile',seed);
    try {
      run.wait(10);
      const prizes=run.world.snapshot().prizes;
      console.log('random-pile',seed,'remaining',prizes.length,'catches',run.game.progress.catches);
      assert.equal(prizes.length,8);
      assert.equal(run.game.progress.catches,0);
      assert.ok(prizes.every(p=>Number.isFinite(p.x+p.y+p.angle)&&p.y>-.1));
      assert.ok(prizes.some(p=>p.bounds.bottom>.4));
    }finally{run.dispose();}
  }
});

test('refilling an empty cabinet changes the random pile but retrying a non-empty cabinet never rearranges it',()=>{
  const run=setup(60,['rabbit','bear','sheep','dragon'],false,undefined,'pile',42);
  try {
    const original=run.world.snapshot().prizes;
    run.world.refill();
    assert.deepEqual(run.world.snapshot().prizes,original);
    original.forEach(p=>run.world.removePrize(p.id));
    run.world.refill();
    const fresh=run.world.snapshot().prizes;
    assert.equal(fresh.length,8);
    assert.notDeepEqual(fresh.map(p=>[p.kind,p.x,p.y,p.angle]),original.map(p=>[p.kind,p.x,p.y,p.angle]));
    assert.ok(fresh.every(p=>!original.some(q=>p.id===q.id)));
  }finally{run.dispose();}
});

test('eight-character piles include every new character and keep all physical prizes after settling',()=>{
  const kinds=['rabbit','bear','sheep','dragon','melon-soda-penguin','caramel-fox','banana-giraffe','dandelion-lion'] as const;
  for(const fps of [30,60,120])for(const seed of [1,5,21]) {
    const run=setup(fps,[...kinds],false,undefined,'pile',seed);
    try {
      run.wait(10);const prizes=run.world.snapshot().prizes;
      assert.equal(prizes.length,8);assert.equal(run.game.progress.catches,0);
      assert.equal(new Set(prizes.map(p=>p.kind)).size,8);
      assert.ok(prizes.every(p=>Number.isFinite(p.x+p.y+p.angle)&&p.y>-.1));
      assert.ok(prizes.some(p=>p.bounds.bottom>.4));
      console.log('eight-character pile',fps,seed,'stable');
    }finally{run.dispose();}
  }
});
