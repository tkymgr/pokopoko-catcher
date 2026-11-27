<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { CHUTE_SCREEN } from '../physics/contracts.ts';
import type { Progress } from '../game/types.ts';
import type { PhysicalState } from '../game/physics-round.ts';
import type { createCatcherScene } from '../physics/catcher-scene.ts';
const props=defineProps<{progress:Progress;paused:boolean}>();
const emit=defineEmits<{frame:[PhysicalState];error:[string]}>();
const canvas=ref<HTMLCanvasElement>();
let scene:Awaited<ReturnType<typeof createCatcherScene>>|undefined;
let disposed=false;
onMounted(async()=>{
  try {
    const {createCatcherScene}=await import('../physics/catcher-scene.ts');
    if(disposed)return;
    const result=await createCatcherScene(canvas.value!,props.progress,s=>{if(!disposed)emit('frame',s);});
    if(disposed)result.dispose();else{scene=result;scene.pause(props.paused);}
  } catch(error) {if(!disposed)emit('error','盤面を準備できませんでした。再読み込みしてください。');}
});
watch(()=>props.paused,value=>scene?.pause(value));
onBeforeUnmount(()=>{disposed=true;scene?.dispose();});
defineExpose({
  aimAt:(x:number)=>scene?.game.aimAt(x),move:(direction:number,dt:number)=>scene?.game.move(direction,dt),
  grab:()=>scene?.game.grab(),nextRound:()=>scene?.game.nextRound(),toggleSetting:(key:'sound'|'assist')=>scene?.game.toggleSetting(key),
});
</script>
<template><div class="physical-stage" :style="{'--chute-left': `${(CHUTE_SCREEN.left-2)/10}%`}"><canvas ref="canvas" aria-hidden="true" /></div></template>
<style scoped>
.physical-stage{position:absolute;inset:0;pointer-events:none;z-index:1;overflow:hidden;clip-path:polygon(0 0,100% 0,100% 88.8%,var(--chute-left) 88.8%,var(--chute-left) 100%,0 100%)}
canvas{display:block;width:100%;height:100%}
</style>
