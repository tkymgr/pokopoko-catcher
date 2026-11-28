import * as pc from 'playcanvas';
import Ammo from 'sync-ammo/dist/ammo.module.js';
import { PhysicsRound, type PhysicalState } from '../game/physics-round.ts';
import type { Progress } from '../game/types.ts';
import { CatcherWorld } from './catcher-world.ts';
import { createFingerVisual } from './finger.ts';
import { CABINET } from './contracts.ts';
import { PRIZE_ART } from './prize-shapes.ts';

export async function createCatcherScene(canvas:HTMLCanvasElement,progress:Progress,report:(state:PhysicalState)=>void) {
  Object.assign(globalThis,{Ammo});
  const app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:true,antialias:true}});
  app.systems.rigidbody!.onLibraryLoaded();app.maxDeltaTime=.05;
  const world=new CatcherWorld(app);
  const game=new PhysicsRound(world,progress);
  const materials:pc.StandardMaterial[]=[], meshes:pc.Mesh[]=[], assets:pc.Asset[]=[];
  let resize:ResizeObserver|undefined;
  let paused=false;
  let disposed=false;
  const visibility=()=>{app.timeScale=document.hidden||paused?0:1;};
  const material=(color:string)=>{
    const m=new pc.StandardMaterial();m.useLighting=false;m.diffuse.set(0,0,0);m.emissive=new pc.Color().fromString(color);m.update();materials.push(m);return m;
  };
  const dispose=()=>{
    if(disposed)return;
    disposed=true;
    resize?.disconnect();document.removeEventListener('visibilitychange',visibility);
    world.dispose();
    // GPU-backed resources must be released before app.destroy() destroys the device.
    for(const child of [...app.root.children])child.destroy();
    materials.forEach(m=>m.destroy());meshes.forEach(m=>m.destroy());assets.forEach(a=>a.unload());
    app.destroy();
  };
  try {
    app.setCanvasFillMode(pc.FILLMODE_NONE,canvas.clientWidth,canvas.clientHeight);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    app.graphicsDevice.maxPixelRatio=Math.min(window.devicePixelRatio,2);
    const camera=new pc.Entity('cabinet-camera');
    camera.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,orthoHeight:CABINET.height/(2*CABINET.scale),clearColor:new pc.Color(0,0,0,0)});
    camera.setPosition(0,(CABINET.floorY-CABINET.height/2)/CABINET.scale,20);app.root.addChild(camera);
    const art=async(kind:string,source:readonly number[],bounds:readonly number[],width:number,height:number)=>{
      const asset=new pc.Asset(kind,'texture',{url:`${import.meta.env.BASE_URL}art/${kind}.png`});assets.push(asset);app.assets.add(asset);
      await new Promise<void>((resolve,reject)=>{asset.ready(()=>resolve());asset.once('error',reject);app.assets.load(asset);});
      const m=material('#ffffff');m.emissiveMap=asset.resource!;m.opacityMap=asset.resource!;m.opacityMapChannel='a';
      m.emissiveMapTiling=new pc.Vec2((bounds[2]-bounds[0])/source[0],(bounds[3]-bounds[1])/source[1]);
      m.emissiveMapOffset=new pc.Vec2(bounds[0]/source[0],(source[1]-bounds[3])/source[1]);
      m.opacityMapTiling=m.emissiveMapTiling;m.opacityMapOffset=m.emissiveMapOffset;
      m.blendType=pc.BLEND_NORMAL;m.depthWrite=false;m.cull=pc.CULLFACE_NONE;m.update();
      const mesh=pc.createPlane(app.graphicsDevice,{halfExtents:new pc.Vec2(width/2,height/2)});meshes.push(mesh);
      return {mesh,material:m};
    };
    const templates=new Map<string,Awaited<ReturnType<typeof art>>>();
    // Texture loading is independent; simulation starts only when every visible PNG is ready.
    await Promise.all(Object.entries(PRIZE_ART).map(async([kind,a])=>templates.set(kind,await art(kind,a.source,a.bounds,a.width,a.height))));
    const whaleArt=await art('whale',[1752,897],[269,125,1557,805],2.57,1.36);
    const plane=(name:string,t:Awaited<ReturnType<typeof art>>)=>{
      const e=new pc.Entity(name);e.addComponent('render',{meshInstances:[new pc.MeshInstance(t.mesh,t.material)]});e.setEulerAngles(90,0,0);app.root.addChild(e);return e;
    };
    const whale=plane('whale-art',whaleArt);
    const sprites=new Map<string,pc.Entity>();
    const brown=material('#63351f'),cream=material('#fff2ce'),pink=material('#f5aabd');
    const fingers=[-1,1].map(side=>createFingerVisual(app.root,side,brown,cream,pink));
    const cable=new pc.Entity('cable');app.root.addChild(cable);cable.addComponent('render',{type:'box',material:brown});
    const cart=new pc.Entity('cart');app.root.addChild(cart);cart.addComponent('render',{type:'box',material:material('#c6b4d4')});cart.setLocalScale(.72,.3,.1);
    app.on('update',(dt:number)=>{
      if(dt>0&&!paused&&!document.hidden) {world.step(dt);game.tick(dt);}
      const s=world.snapshot();
      const present=new Set(s.prizes.map(p=>p.id));
      for(const [id,e] of sprites)if(!present.has(id)){e.destroy();sprites.delete(id);}
      for(const p of s.prizes) {
        let e=sprites.get(p.id);if(!e){e=plane(p.id,templates.get(p.kind)!);sprites.set(p.id,e);}
        const offset=PRIZE_ART[p.kind].offsetY,angle=p.angle*Math.PI/180;
        e.setPosition(p.x-offset*Math.sin(angle),p.y+offset*Math.cos(angle),.3);e.setEulerAngles(90,0,p.angle);
      }
      whale.setPosition(s.claw.x,s.claw.y+.15,.5);whale.setEulerAngles(90,0,s.claw.angle);
      s.fingers.forEach((p,i)=>{fingers[i].setPosition(p.x,p.y,0);fingers[i].setEulerAngles(0,0,p.angle);});
      const top=(440-35)/70, length=Math.max(.05,top-(s.carrier.y+.55));
      cable.setPosition(s.carrier.x,top-length/2,.05);cable.setLocalScale(.08,length,.05);
      cart.setPosition(s.carrier.x,(440-26)/70,.1);
      report(game.snapshot());
    });
    const fit=()=>{
      const width=canvas.parentElement!.clientWidth,height=canvas.parentElement!.clientHeight;
      if(width<=0||height<=0)return;
      // Match the SVG backdrop's xMidYMid meet, including any narrow-screen letterboxing.
      camera.camera!.orthoHeight=Math.max(CABINET.height,CABINET.width/(width/height))/(2*CABINET.scale);
      app.resizeCanvas(width,height);
    };
    resize=new ResizeObserver(fit);resize.observe(canvas.parentElement!);fit();
    document.addEventListener('visibilitychange',visibility);visibility();app.start();
    report(game.snapshot());
    return {game,pause:(value:boolean)=>{paused=value;visibility();},dispose};
  } catch(error) {dispose();throw error;}
}
