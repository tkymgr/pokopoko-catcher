import * as pc from 'playcanvas';

/** Metres, relative to the finger body's centre; the hinge is at (0, .65). */
export function fingerGeometry(side:number) {
  const points=[{x:0,y:.65},{x:side*.27,y:-.02},{x:-side*.12,y:-.65}];
  const segments=points.slice(0,-1).map((a,i)=>{
    const b=points[i+1],dx=b.x-a.x,dy=b.y-a.y;
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)*180/Math.PI-90};
  });
  return {segments,tip:points[2]};
}

export function createFingerCollider(parent:pc.Entity,x:number,y:number,side:number) {
  const e=new pc.Entity('finger');parent.addChild(e);e.setPosition(x,y,0);
  e.addComponent('collision',{type:'compound'});
  const shape=fingerGeometry(side);
  for(const s of shape.segments) {
    const part=new pc.Entity('finger-segment');e.addChild(part);part.setLocalPosition(s.x,s.y,0);part.setLocalEulerAngles(0,0,s.angle);
    part.addComponent('collision',{type:'box',halfExtents:new pc.Vec3(.11,s.length/2,.25)});
  }
  const pad=new pc.Entity('finger-pad');e.addChild(pad);pad.setLocalPosition(shape.tip.x,shape.tip.y,0);
  pad.addComponent('collision',{type:'sphere',radius:.13});
  return e;
}

export function createFingerVisual(parent:pc.Entity,side:number,brown:pc.StandardMaterial,cream:pc.StandardMaterial,pink:pc.StandardMaterial) {
  const root=new pc.Entity('bent-finger-art');parent.addChild(root);
  const shape=fingerGeometry(side);
  for(const s of shape.segments)for(const [width,z,material] of [[.24,.12,brown],[.14,.15,cream]] as const) {
    const e=new pc.Entity('finger-segment-art');root.addChild(e);e.addComponent('render',{type:'box',material});
    e.setLocalPosition(s.x,s.y,z);e.setLocalScale(width,s.length+.04,.04);e.setLocalEulerAngles(0,0,s.angle);
  }
  // Round elbow and tip share the same geometry as the collision shape.
  const elbow={x:side*.27,y:-.02};
  for(const p of [elbow,shape.tip])for(const [size,z,material] of [[.28,.18,brown],[.19,.21,p===shape.tip?pink:cream]] as const) {
    const e=new pc.Entity('finger-cap');root.addChild(e);e.addComponent('render',{type:'sphere',material});
    e.setLocalPosition(p.x,p.y,z);e.setLocalScale(size,size,.06);
  }
  return root;
}
