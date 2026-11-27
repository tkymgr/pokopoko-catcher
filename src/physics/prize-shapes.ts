import { ART_HULLS } from './art-hulls.ts';
import type { ToyKind } from '../game/types.ts';
import type { Bounds, Pose } from './contracts.ts';

export type Shape = { x: number; y: number; w: number; h: number };
export type PrizeArt = { source: [number, number]; bounds: [number, number, number, number]; width: number; height: number; offsetY: number; mass: number; shapes: Shape[] };
export const PRIZE_ART: Record<ToyKind, PrizeArt> = {
  bear: {
    source: [1312,1199], bounds:[279,72,1020,1105], width:1.22,height:1.7,offsetY:.115,mass:.65,
    shapes:[{x:0,y:-.35,w:.55,h:.38},{x:0,y:.25,w:.66,h:.42},{x:0,y:.8,w:.4,h:.16}],
  },
  rabbit: {
    source:[1312,1199],bounds:[322,171,1060,1030],width:1.45,height:1.69,offsetY:.115,mass:.55,
    shapes:[{x:0,y:-.35,w:.4,h:.38},{x:-.1,y:.15,w:.62,h:.38},{x:-.5,y:.68,w:.16,h:.28},{x:.57,y:.45,w:.155,h:.21}],
  },
  sheep: {
    source:[1536,1024],bounds:[208,81,1317,963],width:1.8,height:1.43,offsetY:0,mass:.6,
    shapes:[{x:0,y:-.12,w:.72,h:.4},{x:0,y:.35,w:.54,h:.3},{x:-.65,y:.03,w:.22,h:.3},{x:.65,y:.03,w:.22,h:.3},{x:-.35,y:-.58,w:.16,h:.13},{x:.35,y:-.58,w:.16,h:.13}],
  },
  dragon: {
    source:[1536,1024],bounds:[146,149,1389,882],width:2.15,height:1.27,offsetY:0,mass:.7,
    shapes:[{x:-.58,y:.1,w:.49,h:.43},{x:.05,y:-.2,w:.5,h:.34},{x:.65,y:-.12,w:.35,h:.18},{x:.91,y:.24,w:.12,h:.28},{x:1.01,y:.48,w:.08,h:.14}],
  },
};

// Alpha silhouette bounds rotate with the body, independently of collider AABBs.
// A small margin covers the four-pixel extraction sampling and antialiased edges.
export function visibleBounds(pose: Pose, art: Pick<PrizeArt,'width'|'height'|'offsetY'>, kind?:ToyKind): Bounds {
  const angle=pose.angle*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
  const rectangle=[[-art.width/2,art.offsetY-art.height/2],[art.width/2,art.offsetY-art.height/2],[-art.width/2,art.offsetY+art.height/2],[art.width/2,art.offsetY+art.height/2]];
  const corners=kind ? ART_HULLS[kind].map(([x,y])=>[x*art.width,y*art.height+art.offsetY]) : rectangle;
  const points=corners.map(([x,y])=>({x:pose.x+x*c-y*s,y:pose.y+x*s+y*c}));
  const margin=kind ? .012 : 0;
  return {left:Math.min(...points.map(p=>p.x))-margin,right:Math.max(...points.map(p=>p.x))+margin,bottom:Math.min(...points.map(p=>p.y))-margin,top:Math.max(...points.map(p=>p.y))+margin};
}
