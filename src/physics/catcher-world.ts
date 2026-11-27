import * as pc from 'playcanvas';
import type { ToyKind } from '../game/types.ts';
import { CABINET, type CatcherAdapter, type CatchEvent, type Pose } from './contracts.ts';
import { PRIZE_ART, visibleBounds } from './prize-shapes.ts';
import { createFingerCollider } from './finger.ts';
import { createPileLayout, DEFAULT_KINDS, type PrizePlacement } from './pile-layout.ts';
import { ChuteTracker } from './chute.ts';

type Prize = { entity: pc.Entity; kind: ToyKind; contactAt: number };
export class CatcherWorld implements CatcherAdapter {
  private root = new pc.Entity('catcher-world');
  private carrier: pc.Entity;
  private claw: pc.Entity;
  private fingers: pc.Entity[]=[];
  private joints: pc.Entity[]=[];
  private prizes = new Map<string,Prize>();
  private chute = new ChuteTracker();
  private catches: CatchEvent[]=[];
  private serial=0;
  private time=0;
  private target:{x:number;y:number;closed:boolean;assist:boolean}={x:CABINET.homeX,y:CABINET.homeY,closed:false,assist:false};
  private velocity={x:0,y:0};

  private kinds:readonly ToyKind[];
  private layout:'pile'|'line'|readonly PrizePlacement[];
  private pileSeed:number|undefined;
  constructor(app: pc.AppBase, kinds: readonly ToyKind[]=DEFAULT_KINDS, layout:'pile'|'line'|readonly PrizePlacement[]='pile',pileSeed?:number) {
    this.kinds=kinds;this.layout=layout;this.pileSeed=pileSeed;
    app.root.addChild(this.root);
    app.systems.rigidbody!.gravity.set(0,-9.81,0);
    app.systems.rigidbody!.fixedTimeStep=1/60;
    app.systems.rigidbody!.maxSubSteps=4;
    const left=-1000/140, right=1000/140;
    this.box('floor',(left+CABINET.holeLeft)/2,-.2,(CABINET.holeLeft-left)/2,.2,'static');
    this.box('right-rim',(CABINET.holeRight+right)/2,-.2,(right-CABINET.holeRight)/2,.2,'static');
    this.box('left-wall',left-.12,2,.12,5,'static');
    this.box('right-wall',right+.12,2,.12,5,'static');
    // Inner lining keeps the visible silhouette clear of the rim despite collision skin.
    this.box('chute-left',CABINET.holeLeft-.1+.12,-2,.1,1.8,'static');
    this.box('chute-right',CABINET.holeRight+.1-.12,-2,.1,1.8,'static');
    const trigger=new pc.Entity('chute-trigger');
    this.root.addChild(trigger);trigger.setPosition(CABINET.homeX,-2,0);
    trigger.addComponent('collision',{type:'box',halfExtents:new pc.Vec3((CABINET.holeRight-CABINET.holeLeft)/2,2,.7)});
    trigger.collision!.on('triggerenter',(e:pc.Entity)=>this.chute.enter(e.name));
    trigger.collision!.on('triggerleave',(e:pc.Entity)=>this.chute.leave(e.name));

    this.carrier=this.box('hanger',CABINET.homeX,CABINET.homeY+.55,.12,.08,'kinematic');
    this.claw=this.box('whale-body',CABINET.homeX,CABINET.homeY,.63,.18,'dynamic',1.5);
    this.hinge('suspension',this.claw,this.carrier,CABINET.homeX,CABINET.homeY+.55,-22,22,0,0);
    for(const side of [-1,1]) {
      const finger=createFingerCollider(this.root,CABINET.homeX+side*.88,CABINET.homeY-.65,side);
      this.body(finger,'dynamic',.15);
      this.fingers.push(finger);
      finger.collision!.on('contact',(event:pc.ContactResult)=>{
        const prize=this.prizes.get(event.other.name);if(prize)prize.contactAt=this.time;
      });
      this.hinge('finger-hinge',finger,this.claw,CABINET.homeX+side*.88,CABINET.homeY,side<0?-20:-35,side<0?35:20,side<0?-37:37,8.5);
    }
    this.refill();
  }
  private body(e:pc.Entity,type:'static'|'dynamic'|'kinematic',mass:number) {
    e.addComponent('rigidbody',{type,mass,friction:.85,restitution:.03,linearDamping:.08,angularDamping:.2,linearFactor:new pc.Vec3(1,1,0),angularFactor:new pc.Vec3(0,0,1)});
  }
  private box(name:string,x:number,y:number,w:number,h:number,type:'static'|'dynamic'|'kinematic',mass=0) {
    const e=new pc.Entity(name);this.root.addChild(e);e.setPosition(x,y,0);
    e.addComponent('collision',{type:'box',halfExtents:new pc.Vec3(w,h,.25)});this.body(e,type,mass);return e;
  }
  private hinge(name:string,a:pc.Entity,b:pc.Entity,x:number,y:number,min:number,max:number,speed:number,force:number) {
    const e=new pc.Entity(name);this.root.addChild(e);e.setPosition(x,y,0);e.setEulerAngles(0,-90,0);
    e.addComponent('joint',{type:pc.JOINTTYPE_HINGE,entityA:a,entityB:b,enableLimits:true,limits:new pc.Vec2(min,max),motorSpeed:speed,maxMotorForce:force});
    this.joints.push(e);return e;
  }
  refill() {
    if(this.prizes.size) return;
    const placements=typeof this.layout!=='string'?this.layout:this.layout==='pile'?createPileLayout(this.kinds,this.pileSeed===undefined?undefined:this.pileSeed++):this.kinds.map((kind,index)=>({
      kind,x:this.kinds.length===1?-2.5:(160+index*165-500)/70,
      y:-Math.min(...PRIZE_ART[kind].shapes.map(p=>p.y-p.h))+.03,angle:0,
    }));
    placements.forEach(({kind,x,y,angle})=>{
      const art=PRIZE_ART[kind], id=`${kind}-${this.serial++}`;
      const e=new pc.Entity(id);this.root.addChild(e);
      // Initial spawn only. Contacts determine every subsequent position and rotation.
      e.setPosition(x,y,0);e.setEulerAngles(0,0,angle);
      e.addComponent('collision',{type:'compound'});
      for(const shape of art.shapes) {
        const child=new pc.Entity('prize-shape');e.addChild(child);child.setLocalPosition(shape.x,shape.y,0);
        child.addComponent('collision',{type:'box',halfExtents:new pc.Vec3(shape.w,shape.h,.25)});
      }
      this.body(e,'dynamic',art.mass);this.prizes.set(id,{entity:e,kind,contactAt:-Infinity});
    });
  }
  command(x:number,y:number,closed:boolean,assist:boolean,force=8.5) {
    if(!Number.isFinite(x+y+force))return;
    this.target={x:pc.math.clamp(x,CABINET.minX,CABINET.maxX),y:pc.math.clamp(y,1.3,CABINET.homeY),closed,assist};
    this.joints.slice(1).forEach((e,i)=>{
      e.joint!.motorSpeed=(i===0?1:-1)*(closed?37:-37);
      e.joint!.maxMotorForce=closed?pc.math.clamp(force,.05,12):8.5;
    });
  }
  /** Called once per app update; PlayCanvas alone steps all dynamic bodies. */
  step(elapsed:number) {
    if(!Number.isFinite(elapsed)||elapsed<=0)return;
    const dt=Math.min(elapsed,.05);this.time+=dt;
    const p=this.carrier.getPosition();
    const next=(axis:'x'|'y',goal:number,current:number)=>{
      const delta=goal-current, speed=this.target.assist ? .5 : .65;
      const wanted=Math.sign(delta)*Math.min(speed,Math.sqrt(2*.7*Math.abs(delta)));
      this.velocity[axis]+=pc.math.clamp(wanted-this.velocity[axis],-.7*dt,.7*dt);
      const change=this.velocity[axis]*dt;
      if(Math.abs(delta)<Math.abs(change)) {this.velocity[axis]=0;return goal;}
      return current+change;
    };
    this.carrier.setPosition(next('x',this.target.x,p.x),next('y',this.target.y+.55,p.y),0);
    this.claw.rigidbody!.activate();this.fingers.forEach(e=>e.rigidbody!.activate());
    this.catches.push(...this.chute.observe(this.snapshot().prizes));
  }
  private pose(e:pc.Entity):Pose {const p=e.getPosition();return {x:p.x,y:p.y,angle:e.getEulerAngles().z};}
  snapshot() {
    return {carrier:{...this.pose(this.carrier),y:this.carrier.getPosition().y-.55},claw:this.pose(this.claw),fingers:this.fingers.map(e=>this.pose(e)),prizes:[...this.prizes].map(([id,p])=>{
      const pose=this.pose(p.entity);
      return {...pose,id,kind:p.kind,bounds:visibleBounds(pose,PRIZE_ART[p.kind],p.kind),velocityY:p.entity.rigidbody!.linearVelocity.y,touchingFinger:this.time-p.contactAt<.12};
    })};
  }
  takeCatches() {const caught=this.catches;this.catches=[];return caught;}
  removePrize(id:string) {const p=this.prizes.get(id);if(p){p.entity.destroy();this.prizes.delete(id);}}
  dispose() {this.joints.forEach(e=>e.destroy());this.root.destroy();this.prizes.clear();}
}
