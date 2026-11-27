import test from 'node:test';
import assert from 'node:assert/strict';
import * as pc from 'playcanvas';
import Ammo from 'sync-ammo/dist/ammo.module.js';
import { CatcherWorld } from '../src/physics/catcher-world.ts';
import { CABINET } from '../src/physics/contracts.ts';
import type { PrizePlacement } from '../src/physics/pile-layout.ts';

Object.assign(globalThis,{Ammo});
function drop(placements:PrizePlacement[],fps=60) {
  const canvas={width:1,height:1,id:'chute-drop-test',addEventListener(){},removeEventListener(){}} as unknown as HTMLCanvasElement;
  const app=new pc.AppBase(canvas),options=new pc.AppOptions();
  options.graphicsDevice=new pc.NullGraphicsDevice(canvas);
  options.componentSystems=[pc.CollisionComponentSystem,pc.RigidBodyComponentSystem,pc.JointComponentSystem];
  app.init(options);app.systems.rigidbody!.onLibraryLoaded();
  const world=new CatcherWorld(app,['dragon'],placements);
  const caught:string[]=[];
  app.on('update',(dt:number)=>{
    world.step(dt);
    for(const event of world.takeCatches()) {
      const p=world.snapshot().prizes.find(p=>p.id===event.id)!;
      assert.ok(p.bounds.top<=CABINET.hiddenTop);
      assert.ok(p.bounds.left>=CABINET.holeLeft&&p.bounds.right<=CABINET.holeRight);
      caught.push(event.id);world.removePrize(event.id);
    }
  });
  try {
    for(let n=0;n<12*fps;n++)app.update(1/fps);
    return {caught,remaining:world.snapshot().prizes};
  }finally{world.dispose();app.destroy();}
}

test('dragons dropped at different angles pass through the chute with head and tail intact',()=>{
  for(const fps of [30,60,120]) {
    const results=[0,30,60,90,150,180].map(angle=>{
      const result=drop([{kind:'dragon',x:CABINET.homeX,y:2,angle}],fps);
      return {angle,caught:result.caught.length,remaining:result.remaining.map(p=>({y:p.y,angle:p.angle}))};
    });
    console.log('dragon drops',fps,results);
    assert.ok(results.every(r=>r.caught===1),'all centered orientations should physically pass through the opening');
  }
});

test('a broadside dragon does not seal the chute against the next prize',()=>{
  const result=drop([
    {kind:'dragon',x:CABINET.homeX,y:.7,angle:0},
    {kind:'bear',x:CABINET.homeX,y:2.6,angle:0},
  ]);
  assert.equal(result.caught.length,2);
  assert.equal(new Set(result.caught).size,2);
  assert.equal(result.remaining.length,0);
});

test('small release offsets do not wedge a dragon across the inner lining',()=>{
  const results=[];
  for(const angle of [0,30,180])for(const offset of [-.15,.15]) {
    const result=drop([{kind:'dragon',x:CABINET.homeX+offset,y:2,angle}]);
    results.push({angle,offset,caught:result.caught.length});
  }
  console.log('offset dragon drops',results);
  assert.ok(results.every(r=>r.caught===1));
});
