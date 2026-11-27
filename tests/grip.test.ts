import test from 'node:test';
import assert from 'node:assert/strict';
import {PhysicsRound} from '../src/game/physics-round.ts';
import {GRIP} from '../src/game/grip.ts';
import {CABINET,type CatcherAdapter,type Pose} from '../src/physics/contracts.ts';
import {createProgress} from '../src/game/game.ts';

// A recording adapter tests the draw/command contract; real Ammo trials cover slipping.
function recordingWorld() {
  let pose:Pose={x:CABINET.homeX,y:CABINET.homeY,angle:0};
  const commands:{force:number;closed:boolean}[]=[];
  const world:CatcherAdapter={
    snapshot:()=>({carrier:pose,claw:pose,fingers:[],prizes:[{id:'bear',kind:'bear',x:-3,y:.8,angle:0,velocityY:0,touchingFinger:false,bounds:{left:-3.6,right:-2.4,bottom:0,top:1.7}}]}),
    command:(x,y,closed,_assist,force)=>{pose={x,y,angle:0};commands.push({force,closed});},
    takeCatches:()=>[],removePrize:()=>assert.fail('no prize can be removed without a chute event'),refill:()=>{},
  };
  return {world,commands};
}

test('only the lowest one percent of accepted normal grip draws select strong torque',()=>{
  let strong=0;
  for(let i=0;i<100;i++) {
    const r=recordingWorld();const game=new PhysicsRound(r.world,createProgress(),()=>i/100);
    game.grab();strong+=Number(r.commands.at(-1)!.force===GRIP.strongForce);
  }
  assert.equal(strong,1);
  for(const roll of [.009999,.01,.999999,-1,NaN]) {
    const r=recordingWorld();const game=new PhysicsRound(r.world,createProgress(),()=>roll);game.grab();
    assert.equal(r.commands.at(-1)!.force,roll>=0&&roll<.01?GRIP.strongForce:GRIP.weakForce);
  }
});

test('a grip is drawn once, stays latched through the attempt, and never awards a strong empty grab',()=>{
  let draws=0;
  const r=recordingWorld(),game=new PhysicsRound(r.world,createProgress(),()=>{draws++;return 0;});
  game.grab();game.grab();
  for(let n=0;n<120;n++)game.tick(.05);
  assert.equal(draws,1);
  assert.ok(r.commands.filter(c=>c.closed).every(c=>c.force===GRIP.strongForce));
  assert.equal(game.result?.outcome,'empty');
  assert.equal(game.progress.catches,0);
  assert.equal(JSON.stringify(game.progress).includes('strongGrip'),false);
  game.nextRound();for(let n=0;n<20;n++)game.tick(.05);game.grab();
  assert.equal(draws,2);
});

test('assist uses its own torque without a draw; toggling it never rerolls an active normal grip',()=>{
  let draws=0;
  const progress=createProgress();progress.settings.assist=true;
  const r=recordingWorld(),game=new PhysicsRound(r.world,progress,()=>{draws++;return 0;});
  game.grab();assert.equal(draws,0);assert.equal(r.commands.at(-1)!.force,GRIP.assistForce);
  game.toggleSetting('assist');assert.equal(draws,0);assert.equal(r.commands.at(-1)!.force,GRIP.weakForce);
  const other=recordingWorld(),normal=new PhysicsRound(other.world,createProgress(),()=>{draws++;return .5;});
  normal.grab();normal.toggleSetting('assist');normal.toggleSetting('assist');
  assert.equal(draws,1);assert.equal(other.commands.at(-1)!.force,GRIP.weakForce);
});
