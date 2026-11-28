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
  'melon-soda-penguin': {
    source:[1199,1312],bounds:[246,116,914,1246],width:1.017,height:1.72,offsetY:0,mass:.56,
    shapes:[{x:0,y:.12,w:.49,h:.32},{x:0,y:.56,w:.34,h:.17},{x:.26,y:.70,w:.06,h:.14},{x:0,y:.79,w:.075,h:.07},{x:0,y:-.43,w:.38,h:.27},{x:-.41,y:-.42,w:.10,h:.18},{x:.41,y:-.42,w:.10,h:.18},{x:-.22,y:-.77,w:.14,h:.07},{x:.22,y:-.77,w:.14,h:.07}],
  },
  'caramel-fox': {
    source:[1312,1199],bounds:[296,136,1000,1096],width:1.32,height:1.8,offsetY:0,mass:.6,
    shapes:[{x:-.03,y:.25,w:.59,h:.36},{x:-.37,y:.71,w:.17,h:.17},{x:.37,y:.71,w:.17,h:.17},{x:0,y:.64,w:.20,h:.12},{x:0,y:-.48,w:.37,h:.27},{x:.49,y:-.45,w:.15,h:.34},{x:-.23,y:-.81,w:.15,h:.08},{x:.23,y:-.81,w:.15,h:.08}],
  },
  'banana-giraffe': {
    source:[1086,1448],bounds:[167,81,919,1389],width:1.15,height:2,offsetY:0,mass:.62,
    shapes:[{x:0,y:.42,w:.45,h:.35},{x:-.44,y:.68,w:.10,h:.12},{x:.44,y:.68,w:.10,h:.12},{x:-.18,y:.91,w:.06,h:.08},{x:.18,y:.91,w:.06,h:.08},{x:.22,y:.78,w:.18,h:.12},{x:0,y:-.12,w:.15,h:.24},{x:0,y:-.60,w:.31,h:.23},{x:-.34,y:-.55,w:.10,h:.18},{x:.34,y:-.55,w:.10,h:.18},{x:-.18,y:-.92,w:.13,h:.07},{x:.18,y:-.92,w:.13,h:.07},{x:.48,y:-.70,w:.075,h:.13}],
  },
  'dandelion-lion': {
    source:[1312,1199],bounds:[261,95,1033,1113],width:1.403,height:1.85,offsetY:0,mass:.66,
    shapes:[{x:0,y:.30,w:.56,h:.47},{x:-.55,y:.28,w:.13,h:.30},{x:.55,y:.28,w:.13,h:.30},{x:0,y:.77,w:.18,h:.15},{x:-.36,y:.65,w:.20,h:.18},{x:.36,y:.65,w:.20,h:.18},{x:-.40,y:-.10,w:.18,h:.18},{x:.40,y:-.10,w:.18,h:.18},{x:0,y:-.53,w:.35,h:.24},{x:-.23,y:-.85,w:.16,h:.07},{x:.23,y:-.85,w:.16,h:.07},{x:.59,y:-.44,w:.09,h:.20},{x:.58,y:-.27,w:.12,h:.12}],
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
