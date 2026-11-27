import test from 'node:test';
import assert from 'node:assert/strict';
import { ChuteTracker } from '../src/physics/chute.ts';
import { CABINET, type PrizePose } from '../src/physics/contracts.ts';
import { visibleBounds, PRIZE_ART } from '../src/physics/prize-shapes.ts';
const prize=(y:number,extra:Partial<PrizePose>={}):PrizePose=>({id:'bear-1',kind:'bear',x:CABINET.homeX,y,angle:0,velocityY:-2,touchingFinger:false,bounds:{left:5,right:6,bottom:y-.8,top:y+.9},...extra});

test('chute trigger overlap and a center crossing do not award a partly visible prize',()=>{
  const tracker=new ChuteTracker();tracker.enter('bear-1');
  assert.deepEqual(tracker.observe([prize(1)]),[]);
  assert.deepEqual(tracker.observe([prize(-1.06)]),[]);
  assert.deepEqual(tracker.observe([prize(-1.4,{bounds:{left:CABINET.holeLeft-.01,right:6,bottom:-2,top:-.5}})]),[]);
  assert.deepEqual(tracker.observe([prize(-1.5)]),[{id:'bear-1',kind:'bear'}]);
  assert.deepEqual(tracker.observe([prize(-1.8)]),[]);
  tracker.leave('bear-1');tracker.enter('bear-1');
  assert.deepEqual(tracker.observe([prize(-2)]),[]);
});

test('falling outside the trigger or moving upward cannot award collection progress',()=>{
  const outside=new ChuteTracker();outside.observe([prize(1)]);
  assert.deepEqual(outside.observe([prize(-2)]),[]);
  const upward=new ChuteTracker();upward.enter('bear-1');upward.observe([prize(1)]);
  assert.deepEqual(upward.observe([prize(-2,{velocityY:2})]),[]);
});

test('rotated visible silhouettes use alpha bounds rather than transparent corners',()=>{
  const upright=visibleBounds({x:0,y:0,angle:0},PRIZE_ART.bear,'bear');
  const sideways=visibleBounds({x:0,y:0,angle:90},PRIZE_ART.bear,'bear');
  assert.ok(Math.abs((upright.top-upright.bottom)-(sideways.right-sideways.left))<.001);
  assert.ok(sideways.top<.7);
});
