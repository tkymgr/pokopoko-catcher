import { TOYS } from '../game/catalog.ts';
import type { ToyKind } from '../game/types.ts';
import type { Bounds } from './contracts.ts';
import { CABINET } from './contracts.ts';
import { PRIZE_ART, visibleBounds } from './prize-shapes.ts';

export type PrizePlacement={kind:ToyKind;x:number;y:number;angle:number};
export const DEFAULT_KINDS:readonly ToyKind[]=TOYS.map(t=>t.kind);

/** Exact bounds of the rotated primitive boxes, used only for non-overlapping initial placement. */
function shapeBounds(p:PrizePlacement):Bounds {
  const rad=p.angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  const boxes=PRIZE_ART[p.kind].shapes.map(b=>{
    const x=p.x+b.x*c-b.y*s,y=p.y+b.x*s+b.y*c;
    const w=Math.abs(c)*b.w+Math.abs(s)*b.h,h=Math.abs(s)*b.w+Math.abs(c)*b.h;
    return {left:x-w,right:x+w,bottom:y-h,top:y+h};
  });
  return {left:Math.min(...boxes.map(b=>b.left)),right:Math.max(...boxes.map(b=>b.right)),bottom:Math.min(...boxes.map(b=>b.bottom)),top:Math.max(...boxes.map(b=>b.top))};
}

function spawnBounds(p:PrizePlacement):Bounds {
  const body=shapeBounds(p),art=visibleBounds(p,PRIZE_ART[p.kind],p.kind);
  return {left:Math.min(body.left,art.left),right:Math.max(body.right,art.right),bottom:Math.min(body.bottom,art.bottom),top:Math.max(body.top,art.top)};
}

function randomFromSeed(seed:number) {
  let state=(seed>>>0)||0x9e3779b9;
  return ()=>{
    state^=state<<13;state^=state>>>17;state^=state<<5;
    return (state>>>0)/4294967296;
  };
}

/** Randomizes only new stock. Once spawned, all poses are owned by contact physics. */
export function createPileLayout(kinds:readonly ToyKind[]=DEFAULT_KINDS,seed=Math.floor(Math.random()*4294967296)):PrizePlacement[] {
  if(!kinds.length)return [];
  const random=randomFromSeed(seed);
  const stock=Array.from({length:Math.min(kinds.length*2,8)},(_,i)=>kinds[i%kinds.length]);
  const left=-6.5,right=CABINET.holeLeft-.7,maxTop=3.3;
  const row=(order:ToyKind[],heightCap:number):PrizePlacement[]|undefined=>{
    const pieces: {p:PrizePlacement;bounds:Bounds}[]=[];
    for(const kind of order) {
      let piece:typeof pieces[number]|undefined;
      for(let trial=0;trial<160;trial++) {
        const p={kind,x:0,y:0,angle:random()*360-180},bounds=spawnBounds(p);
        if(bounds.top-bounds.bottom<=heightCap){piece={p,bounds};break;}
      }
      if(!piece)return;
      pieces.push(piece);
    }
    const slack=right-left-pieces.reduce((sum,s)=>sum+s.bounds.right-s.bounds.left,0)-Math.max(0,pieces.length-1)*.06;
    if(slack<0)return;
    const gaps=Array.from({length:pieces.length+1},()=>.1+random());
    const total=gaps.reduce((sum,g)=>sum+g,0);
    let x=left+slack*gaps[0]/total;
    return pieces.map(({p,bounds},i)=>{
      p.x=x-bounds.left;
      x+=bounds.right-bounds.left+.06+slack*gaps[i+1]/total;
      return p;
    });
  };
  // Random species order, angles, gaps and four/five-prize lower layers avoid fixed slots.
  for(let attempt=0;attempt<64;attempt++) {
    const order=[...stock];
    for(let i=order.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];
    }
    const lowerCount=stock.length<6?stock.length:(random()<.5?4:5);
    const lower=row(order.slice(0,lowerCount),1.8);
    const upper=row(order.slice(lowerCount),1.65);
    if(!lower||!upper)continue;
    const placements:PrizePlacement[]=[],bounds:Bounds[]=[];
    for(const p of [...lower,...upper]) {
      const local=spawnBounds(p);
      const support=bounds.filter(b=>b.right>local.left&&b.left<local.right);
      p.y=Math.max(0,...support.map(b=>b.top))+.04+random()*.02-local.bottom;
      const placed=spawnBounds(p);
      if(placed.top>maxTop)break;
      placements.push(p);bounds.push(placed);
    }
    if(placements.length===stock.length && (stock.length<6||bounds.filter(b=>b.bottom>.4).length>=2))return placements;
  }
  // A known non-overlapping mound is a last resort if the bounded packing cannot fit.
  return fallbackPile(kinds);
}

function fallbackPile(kinds:readonly ToyKind[]):PrizePlacement[] {
  const slots=[
    {x:-5.4,angle:88},{x:-3.3,angle:-92},{x:-1.2,angle:178},{x:1,angle:-2},{x:3.05,angle:-85},
    {x:-3.4,angle:88},{x:-.8,angle:0},{x:1.7,angle:175},
  ];
  const placements:PrizePlacement[]=[];
  for(let i=0;i<Math.min(kinds.length*2,slots.length);i++) {
    const p={kind:kinds[i%kinds.length],...slots[i],y:0};
    const bounds=shapeBounds(p);
    const support=placements.map(shapeBounds).filter(b=>b.right>bounds.left+.04&&b.left<bounds.right-.04);
    p.y=(i<5?0:Math.max(0,...support.map(b=>b.top)))+.06-bounds.bottom;
    placements.push(p);
  }
  return placements;
}
