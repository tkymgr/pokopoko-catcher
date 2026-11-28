import * as pc from 'playcanvas';
import Ammo from 'sync-ammo/dist/ammo.module.js';
import { createFingerVisual, fingerGeometry } from './finger.ts';
import { BEAR_SHAPES, BearWorld } from './bear-world';

export async function createBearScene(canvas:HTMLCanvasElement, report:(height:number, info:string)=>void) {
  Object.assign(globalThis, { Ammo });
  const app=new pc.Application(canvas,{});
  app.systems.rigidbody!.onLibraryLoaded();
  app.maxDeltaTime = .05;
  let sim=new BearWorld(app);
  app.setCanvasFillMode(pc.FILLMODE_NONE, canvas.clientWidth, canvas.clientHeight);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  const camera=new pc.Entity('orthographic');camera.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,orthoHeight:3.4,clearColor:new pc.Color(.99,.96,.86)});
  camera.setPosition(0,3,20);app.root.addChild(camera);
  const materials:pc.StandardMaterial[]=[];
  function material(color:string) {const m=new pc.StandardMaterial();m.useLighting=false;m.emissive=new pc.Color().fromString(color);m.diffuse=new pc.Color(0,0,0);m.update();materials.push(m);return m;}
  const brown=material('#63351f'),cream=material('#fff2ce');
  function box(w:number,h:number,m:pc.StandardMaterial,z=0) {const e=new pc.Entity();e.addComponent('render',{type:'box',material:m});e.setLocalScale(w,h,.1);e.setPosition(0,0,z);app.root.addChild(e);return e;}
  const floor=box(10,.3,material('#b8d9bc'));floor.setPosition(0,-.15,0);
  async function art(kind:string,w:number,h:number,bounds:pc.Vec4) {
    const asset=new pc.Asset(kind,'texture',{url:`${import.meta.env.BASE_URL}art/${kind}.png`});app.assets.add(asset);
    await new Promise<void>((resolve,reject)=>{asset.ready(()=>resolve());asset.once('error',reject);app.assets.load(asset);});
    const m=material('#ffffff');m.emissiveMap=asset.resource!;m.opacityMap=asset.resource!;m.opacityMapChannel='a';m.blendType=pc.BLEND_NORMAL;m.depthWrite=false;m.cull=pc.CULLFACE_NONE;m.update();
    const mesh=pc.createPlane(app.graphicsDevice,{halfExtents:new pc.Vec2(w/2,h/2)});const e=new pc.Entity();e.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,m)]});e.setEulerAngles(90,0,0);
    // UVs crop only transparent margins, matching the existing ArtSprite metadata.
    m.emissiveMapTiling=new pc.Vec2(bounds.z,bounds.w);m.emissiveMapOffset=new pc.Vec2(bounds.x,bounds.y);m.opacityMapTiling=m.emissiveMapTiling;m.opacityMapOffset=m.emissiveMapOffset;m.update();
    app.root.addChild(e);return e;
  }
  try {
    const bear=await art('bear',1.22,1.7,new pc.Vec4(279/1312,(1199-1105)/1199,741/1312,1033/1199));
    const whale=await art('whale',2.15,1.14,new pc.Vec4(269/1752,(897-805)/897,1288/1752,680/897));
    const fingers=[-1,1].map(side=>createFingerVisual(app.root,side,brown,cream,material('#f5aabd')));
    let paused=false;
    let disposed=false;
    let debug=false;
    const outline = (x:number,y:number,w:number,h:number,angle:number) => {
      const a=angle*Math.PI/180, c=Math.cos(a), sn=Math.sin(a);
      const points=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([px,py])=>new pc.Vec3(x+px*c-py*sn,y+px*sn+py*c,.8));
      points.forEach((p,i)=>app.drawLine(p,points[(i+1)%4],new pc.Color(.7,.25,.5),false));
    };
    app.on('update',(dt:number)=>{
      if(document.hidden||paused)return;sim.step(dt);const s=sim.snapshot();
      const angle=s.bear.angle*Math.PI/180;
      bear.setPosition(s.bear.x-.115*Math.sin(angle),s.bear.y+.115*Math.cos(angle),.3);bear.setEulerAngles(90,0,s.bear.angle);
      whale.setPosition(s.carrier.x,s.carrier.y+.15,.5);
      s.fingers.forEach((p,i)=>{fingers[i].setPosition(p.x,p.y,0);fingers[i].setEulerAngles(0,0,p.angle);});
      if(debug) {
        const a=s.bear.angle*Math.PI/180;
        BEAR_SHAPES.forEach(p=>outline(s.bear.x+p.x*Math.cos(a)-p.y*Math.sin(a),s.bear.y+p.x*Math.sin(a)+p.y*Math.cos(a),p.w,p.h,s.bear.angle));
        s.fingers.forEach((p,i)=>{
          const rad=p.angle*Math.PI/180;
          fingerGeometry(i===0?-1:1).segments.forEach(part=>outline(p.x+part.x*Math.cos(rad)-part.y*Math.sin(rad),p.y+part.x*Math.sin(rad)+part.y*Math.cos(rad),.11,part.length/2,p.angle+part.angle));
        });
      }
      report(s.bear.y, `接触 ${s.contacts} / 指 ${s.fingers.map(p=>p.x.toFixed(2)+','+p.y.toFixed(2)).join(' ; ')} / canvas ${canvas.width}×${canvas.height} / camera ${camera.camera!.aspectRatio.toFixed(2)}`);
    });
    const fit = () => { const b = canvas.parentElement!.getBoundingClientRect(); const width=b.width-12, height=b.height-12;
      camera.camera!.orthoHeight=Math.max(3.4,5.6/(width/height));
      app.resizeCanvas(width,height); };
    const visibility = () => { app.timeScale = document.hidden || paused ? 0 : 1; };
    document.addEventListener('visibilitychange', visibility);
    const resize=new ResizeObserver(fit);resize.observe(canvas.parentElement!);fit();visibility();app.start();
    return {aimAtFraction:(x:number)=>sim.aim((x-.5)*camera.camera!.orthoHeight*2*camera.camera!.aspectRatio),get sim(){return sim;},resetDrop:()=>{sim.dispose();sim=new BearWorld(app,{y:3,angle:65});},debug:(value:boolean)=>{debug=value;},pause:(v:boolean)=>{paused=v;visibility();},dispose:()=>{if(disposed)return;disposed=true;resize.disconnect();document.removeEventListener('visibilitychange',visibility);sim.dispose();for(const child of [...app.root.children])child.destroy();materials.forEach(m=>m.destroy());app.destroy();}};
  }catch(error){sim.dispose();app.destroy();throw error;}
}
