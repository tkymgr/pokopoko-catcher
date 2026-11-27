<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref} from 'vue';
import {createBearScene} from '../physics/scene';
const weakGrip=ref(false);
const showDebug=ref(false);
const info=ref('');
const canvas=ref<HTMLCanvasElement>();const error=ref('');const height=ref(0);const ready=ref(false);let scene:Awaited<ReturnType<typeof createBearScene>>|undefined;let disposed=false;
onMounted(async()=>{try{const result=await createBearScene(canvas.value!,(h,i)=>{height.value=h;info.value=i;});if(disposed)result.dispose();else{scene=result;ready.value=true;}}catch(e){error.value=String(e);}});
onBeforeUnmount(()=>{disposed=true;scene?.dispose();});
function aim(e:PointerEvent){const b=canvas.value!.getBoundingClientRect();scene?.aimAtFraction((e.clientX-b.left)/b.width);}
</script>
<template>
  <main class="physics-lab">
    <header><a href="?">← ゲームへ</a><h1>ぷりんくまの つかむ実験</h1><p>盤面をタップして移動 → おろす → とじる → あげる</p></header>
    <div class="physics-stage"><canvas ref="canvas" aria-label="くま1匹と左右の指の物理実験" @pointerdown="aim" /></div>
    <p v-if="error" role="alert">{{error}}</p>
    <p v-else aria-live="polite">{{ready ? '接触と摩擦でつかみます。途中で落ちたくまも再び狙えます。' : 'じゅんび中…'}}</p>
    <nav aria-label="アーム操作"><button :disabled="!ready" @click="scene?.sim.lower()">おろす</button><button :disabled="!ready" @click="scene?.sim.grip(true)">とじる</button><button :disabled="!ready" @click="scene?.sim.lift()">あげる</button><button :disabled="!ready" @click="scene?.sim.grip(false)">ひらく</button></nav>
    <details><summary>実験の情報</summary><label><input v-model="showDebug" type="checkbox" @change="scene?.debug(showDebug)"> 接触形状を表示</label><label><input v-model="weakGrip" type="checkbox" @change="scene?.sim.setMotorForce(weakGrip ? .3 : 10.8)"> 弱いモーターで試す</label><button :disabled="!ready" @click="scene?.sim.lower(true)">浅くおろす</button><button :disabled="!ready" @click="weakGrip=false; scene?.resetDrop()">落下テスト（配置し直す）</button><p>{{info}}<br>くまの重心の高さ：{{height.toFixed(2)}} m。第一段階：穴・獲得・保存との接続は次段階です。</p></details>
  </main>
</template>
<style scoped>
.physics-lab{max-width:1100px;margin:auto;padding:16px;color:#63351f}.physics-lab h1{font-size:1.5rem}.physics-stage{height:min(62vh,600px);border:6px solid #63351f;border-radius:26px;overflow:hidden;background:#fff4db}.physics-stage canvas{width:100%;height:100%;display:block;touch-action:none}.physics-lab nav{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}.physics-lab button{padding:12px 24px;border:3px solid #63351f;border-radius:24px;background:#ffe19b;color:#63351f;font:inherit}.physics-lab button:disabled{opacity:.4}
</style>
