import * as pc from 'playcanvas';
import Ammo from 'sync-ammo/dist/ammo.module.js';
import {CatcherWorld} from '../src/physics/catcher-world.ts';
import {PhysicsRound} from '../src/game/physics-round.ts';
import {GRIP} from '../src/game/grip.ts';
import {createProgress} from '../src/game/game.ts';
import type {ToyKind} from '../src/game/types.ts';

Object.assign(globalThis,{Ammo});
export function gripTrial(force:number,seed:number,kind?:ToyKind,fps=60,offset=0,liftForce=GRIP.liftForce,closeForce=GRIP.closeForce,strong=false) {
  const canvas={width:1,height:1,id:'grip-trial',addEventListener(){},removeEventListener(){}} as unknown as HTMLCanvasElement;
  const app=new pc.AppBase(canvas),options=new pc.AppOptions();options.graphicsDevice=new pc.NullGraphicsDevice(canvas);
  options.componentSystems=[pc.CollisionComponentSystem,pc.RigidBodyComponentSystem,pc.JointComponentSystem];app.init(options);app.systems.rigidbody!.onLibraryLoaded();
  const world=new CatcherWorld(app,kind?[kind]:undefined,kind?'line':'pile',seed);
  const game=new PhysicsRound(world,createProgress(),()=>strong?0:.5,{...GRIP,weakForce:force,liftForce,closeForce});
  let carried=false;
  app.on('update',(dt:number)=>{world.step(dt);game.tick(dt);carried ||= game.phase==='carrying';});
  try {
    for(let i=0;i<fps*8;i++)app.update(1/fps);
    const target=world.snapshot().prizes.sort((a,b)=>b.y-a.y)[0];
    game.aimAt(target.x*70+500+offset);game.grab();
    for(let i=0;i<fps*100&&!game.result;i++)app.update(1/fps);
    if(!game.result)throw Error('trial stalled '+game.phase);
    const prizes=world.snapshot().prizes;
    return {outcome:game.result.outcome,carried,lifted:game.progress.grabs>0,remaining:prizes.length,finite:prizes.every(p=>Number.isFinite(p.x+p.y+p.angle))};
  }finally{world.dispose();app.destroy();}
}

if(process.argv[1]?.endsWith('/grip-trials.ts')) {
  const strong=process.argv.includes('--strong');
  const forces=process.argv.slice(2).filter(s=>s!=='--strong').map(Number);
  for(const force of forces.length?forces:[.6,1,1.5,2,3,4,12]) {
    const cases=[...(['rabbit','bear','sheep','dragon'] as const).map(kind=>gripTrial(force,1,kind,60,0,GRIP.liftForce,GRIP.closeForce,strong)),...Array.from({length:8},(_,i)=>gripTrial(force,i+1,undefined,60,0,GRIP.liftForce,GRIP.closeForce,strong))];
    console.log(JSON.stringify({mode:strong?'strong':'weak',force:strong?GRIP.strongForce:force,trials:cases.length,caught:cases.filter(c=>c.outcome==='catch').length,slipped:cases.filter(c=>c.outcome==='slip').length,empty:cases.filter(c=>c.outcome==='empty').length,carried:cases.filter(c=>c.carried).length,carriedSlips:cases.filter(c=>c.carried&&c.outcome==='slip').length}));
  }
}
