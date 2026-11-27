import { GRIP, type GripTuning } from './grip.ts';
import { createProgress, MAX_COUNT } from './game.ts';
import type { Phase, Progress, RoundResult } from './types.ts';
import { CABINET, toScreen, toWorldX, type CatcherAdapter, type CatcherSnapshot, type Pose } from '../physics/contracts.ts';

export interface PhysicalState {
  phase: Phase; progress: Progress; result: RoundResult|null; round:number;
  claw: {x:number;y:number;open:number}; clawPose:Pose; aimX:number;
  heldId:string|null; fallWasSlip:boolean;
  toys: {id:string;kind:import('./types.ts').ToyKind;x:number;y:number;rotation:number}[];
  fingers:Pose[]; loading:boolean; acceptingInput:boolean;
}
const countUp=(n:number)=>Math.min(MAX_COUNT,n+1);
export class PhysicsRound {
  progress: Progress;
  phase: Phase='idle';
  result:RoundResult|null=null;
  private round=0;
  private targetX=CABINET.homeX as number;
  private targetY=CABINET.homeY as number;
  private closed=false;
  private queued=false;
  private elapsed=0;
  private liftedId:string|null=null;
  private hadLifted=false;
  private roundWon:RoundResult|null=null;
  private awarded=new Set<string>();
  private initialY=new Map<string,number>();
  private world:CatcherAdapter;
  private strongGrip=false;
  private drawGrip:()=>number;
  private grip:Readonly<GripTuning>;
  constructor(world:CatcherAdapter,progress=createProgress(),drawGrip:()=>number=Math.random,grip:Readonly<GripTuning>=GRIP) {
    this.drawGrip=drawGrip;this.grip=grip;
    this.world=world;
    this.progress={...progress,collection:{...progress.collection},settings:{...progress.settings}};
    this.send();
  }
  ready() {return (this.phase==='idle'||this.phase==='aligning')&&!this.queued;}
  aimAt(screenX:number) {
    if(!this.ready()||!Number.isFinite(screenX))return;
    this.targetX=Math.max(CABINET.minX,Math.min(CABINET.maxX,toWorldX(screenX)));
    this.phase='aligning';this.send();
  }
  move(direction:number,dt:number) {
    if(this.ready()&&Number.isFinite(dt)&&dt>0) this.aimAt((this.targetX*70+500)+direction*Math.min(dt,.05)*45.5);
  }
  grab() {
    if(!this.ready())return;
    if(this.progress.settings.assist) {
      const nearest=this.world.snapshot().prizes.sort((a,b)=>Math.abs(a.x-this.targetX)-Math.abs(b.x-this.targetX))[0];
      if(nearest&&Math.abs(nearest.x-this.targetX)<1.1)this.targetX=nearest.x;
    }
    const roll=this.progress.settings.assist?1:this.drawGrip();
    this.strongGrip=Number.isFinite(roll)&&roll>=0&&roll<this.grip.strongChance;
    this.progress={...this.progress,attempts:countUp(this.progress.attempts)};
    this.round++;this.result=null;this.roundWon=null;this.hadLifted=false;this.liftedId=null;
    this.initialY=new Map(this.world.snapshot().prizes.map(p=>[p.id,p.y]));
    this.queued=true;this.phase='aligning';this.send();
  }
  nextRound() {
    if(this.phase!=='success'&&this.phase!=='miss')return;
    this.world.refill();this.result=null;this.roundWon=null;this.queued=false;this.liftedId=null;this.hadLifted=false;
    this.targetX=CABINET.homeX;this.targetY=CABINET.homeY;this.closed=false;
    this.transition('returning');this.send();
  }
  toggleSetting(key:'sound'|'assist') {
    this.progress={...this.progress,settings:{...this.progress.settings,[key]:!this.progress.settings[key]}};
    this.send();
  }
  private transition(phase:Phase) {this.phase=phase;this.elapsed=0;}
  private send() {
    const assist=this.progress.settings.assist;
    const weak=this.phase==='closing'?this.grip.closeForce:this.phase==='lifting'?this.grip.liftForce:this.grip.weakForce;
    const force=assist?this.grip.assistForce:this.strongGrip?this.grip.strongForce:weak;
    this.world.command(this.targetX,this.targetY,this.closed,assist,force);
  }
  private atHome(s:CatcherSnapshot) {return Math.abs(s.carrier.x-CABINET.homeX)<.015&&Math.abs(s.carrier.y-CABINET.homeY)<.015;}
  private returning() {
    // Lift the empty claw first, then travel horizontally to the starting point.
    this.targetY=CABINET.homeY;this.closed=false;this.queued=false;this.transition('returning');
  }
  tick(elapsed:number) {
    if(!Number.isFinite(elapsed)||elapsed<=0)return;
    const dt=Math.min(elapsed,.05);this.elapsed+=dt;
    for(const event of this.world.takeCatches()) {
      if(this.awarded.has(event.id))continue;
      this.awarded.add(event.id);
      this.progress={...this.progress,catches:countUp(this.progress.catches),collection:{...this.progress.collection,[event.kind]:countUp(this.progress.collection[event.kind])},lastAttemptSlipped:false};
      this.world.removePrize(event.id);
      if(this.phase!=='idle'&&this.phase!=='aligning'&&this.phase!=='miss'&&this.phase!=='success') this.roundWon={outcome:'catch',kind:event.kind,round:this.round};
    }
    const s=this.world.snapshot();
    const supported=s.prizes.find(p=>p.touchingFinger&&p.y>(this.initialY.get(p.id)??p.y)+.25&&Math.abs(p.x-s.claw.x)<1.8);
    if(supported&&(this.phase==='lifting'||this.phase==='carrying')) {
      if(!this.hadLifted)this.progress={...this.progress,grabs:countUp(this.progress.grabs)};
      this.hadLifted=true;this.liftedId=supported.id;
    }
    switch(this.phase) {
      case 'aligning':
        if(Math.abs(s.carrier.x-this.targetX)<.015) {
          if(this.queued) {
            this.queued=false;
            const under=s.prizes.filter(p=>p.bounds.right>s.carrier.x-.7&&p.bounds.left<s.carrier.x+.7);
            this.targetY=Math.max(1.45,Math.min(3,under.length?Math.max(...under.map(p=>p.bounds.top))+.36:2.05));
            this.transition('descending');
          } else this.transition('idle');
        }
        break;
      case 'descending':
        if(Math.abs(s.carrier.y-this.targetY)<.015) {this.closed=true;this.transition('closing');}
        break;
      case 'closing':
        if(this.elapsed>=1.4){this.targetY=CABINET.homeY;this.transition('lifting');}
        break;
      case 'lifting':
        if(Math.abs(s.carrier.y-CABINET.homeY)<.015) {
          if(supported) {this.targetX=CABINET.homeX;this.transition('carrying');}
          else this.returning();
        }
        break;
      case 'carrying': {
        const prize=s.prizes.find(p=>p.id===this.liftedId);
        if(!this.roundWon && (!prize || (!prize.touchingFinger && prize.bounds.top<s.claw.y-1.5)))this.returning();
        else if(Math.abs(s.carrier.x-CABINET.homeX)<.015) {this.closed=false;this.transition('releasing');}
        break;
      }
      case 'releasing':
        if(this.elapsed>=2.2)this.returning();
        break;
      case 'returning':
        if(Math.abs(s.carrier.y-CABINET.homeY)<.015)this.targetX=CABINET.homeX;
        if(this.atHome(s)&&this.elapsed>.5) {
          if(!this.roundWon&&!this.initialY.size) this.transition('idle');
          else if(this.result===null && this.roundWon) {this.result=this.roundWon;this.transition('success');}
          else if(this.initialY.size) {
            const kind=s.prizes.find(p=>p.id===this.liftedId)?.kind??null;
            this.result={outcome:this.hadLifted?'slip':'empty',kind,round:this.round};
            if(this.hadLifted)this.progress={...this.progress,slips:countUp(this.progress.slips),lastAttemptSlipped:true};
            this.transition('miss');
          } else this.transition('idle');
          this.initialY.clear();
        }
        break;
    }
    this.send();
  }
  snapshot():PhysicalState {
    const s=this.world.snapshot(), carrier=toScreen(s.carrier);
    return {phase:this.phase,progress:this.progress,result:this.result,round:this.round,
      claw:{x:carrier.x,y:carrier.y,open:this.closed ? .14 : 1},clawPose:toScreen(s.claw),aimX:this.targetX*70+500,
      heldId:this.liftedId,fallWasSlip:this.hadLifted&&!this.roundWon,toys:s.prizes.map(p=>{const pose=toScreen(p);return {id:p.id,kind:p.kind,x:pose.x,y:pose.y,rotation:pose.angle};}),
      fingers:s.fingers.map(toScreen),loading:false,acceptingInput:this.ready()};
  }
}
