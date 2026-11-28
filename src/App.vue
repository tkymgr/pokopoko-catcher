<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import ArtSprite from './components/ArtSprite.vue';
import { TOYS } from './game/catalog.ts';
import CatcherStage from './components/CatcherStage.vue';
// CatcherStage owns the engine; Vue receives plain snapshots only.
import ChuteArt from './components/ChuteArt.vue';
import { CHUTE_SCREEN } from './physics/contracts.ts';
import type { PhysicalState } from './game/physics-round.ts';
import UiIcon from './components/UiIcon.vue';
import { createGame, WORLD } from './game/game';
import { loadProgress, saveProgress } from './game/storage';
import { ToyAudio } from './game/audio';
import type { Phase } from './game/types';

const loaded = loadProgress();
const initial=createGame(loaded.progress);
const state = shallowRef<PhysicalState>({...initial,claw:{...initial.claw,x:CHUTE_SCREEN.center},aimX:CHUTE_SCREEN.center,clawPose:{x:CHUTE_SCREEN.center,y:105,angle:0},fingers:[],loading:true,acceptingInput:false});
const board=ref<InstanceType<typeof CatcherStage>>();
const boardError=ref('');
const stage = ref<SVGSVGElement | null>(null);
const activeModal = ref<'collection' | 'settings' | null>(null);
const dialog = ref<HTMLElement | null>(null);
const primary = ref<HTMLButtonElement | null>(null);
const storageNotice = ref(loaded.error || '');
const sound = new ToyAudio();
sound.enabled = state.value.progress.settings.sound;
const ready = computed(() => !state.value.loading && state.value.acceptingInput && !activeModal.value);
const completed = computed(() => TOYS.filter(t => state.value.progress.collection[t.kind] > 0).length);
const wonToy = computed(() => TOYS.find(t => t.kind === state.value.result?.kind));
const celebrating = computed(() => state.value.result?.outcome === 'catch');
const firstOfKind = computed(() => wonToy.value && state.value.progress.collection[wonToy.value.kind] === 1);
const canRetry = computed(() => state.value.phase === 'miss');
const busy = computed(() => !ready.value && !canRetry.value);
const message = computed(() => {
  if(boardError.value)return boardError.value;
  if(state.value.loading)return 'ばんめんを じゅんびしているよ…';
  const phase = state.value.phase;
  if (phase === 'success') return 'やったぁ！ あたらしい おともだち！';
  if (phase === 'miss') return state.value.result?.outcome === 'slip' ? 'あっ！ すべっちゃった。もういちど！' : 'もうすこし よせてみよう！';
  if (phase === 'returning') return 'あなの うえに もどるよ…';
  if (phase === 'carrying') return 'ゆらゆら… そーっと あなへ';
  if (phase === 'releasing' || phase === 'falling') return 'あなの なかへ、ぽとん！';
  if (phase === 'lifting') return state.value.heldId ? 'つかめた！ そーっと はこんでね' : 'あれれ？ もういちど！';
  if (phase === 'descending' || phase === 'closing') return 'ぎゅーっ！ つかまえて…';
  return 'アームを うごかして ねらおう';
});
const buttonText = computed(() => canRetry.value ? 'もういっかい！' : state.value.phase === 'returning' ? 'もどるよ…' : busy.value ? 'そーっと…' : 'つかむ！');
let animation = 0;
let lastTime = 0;
let direction = 0;
let dragging = false;
let returnFocus: HTMLElement | null = null;
const confetti = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 37) % 100}%`, delay: `${-(i % 9) * .19}s`,
  background: ['#f7a8b2', '#a9d9c2', '#f5d673', '#c7b1d8'][i % 4],
  transform: `rotate(${i * 31}deg)`,
}));

function persist() {
  // Do not overwrite a corrupt original record with a new empty session.
  if (loaded.status === 'invalid' || loaded.status === 'unavailable') return;
  if (!saveProgress(state.value.progress)) storageNotice.value = 'このブラウザに記録を保存できませんでした。今はこの画面で遊べます。';
}

function transitionAudio(previous: Phase) {
  if (previous === state.value.phase) return;
  if (state.value.phase === 'closing') sound.play('grab');
  if (state.value.phase === 'lifting' && state.value.heldId) sound.play('lift');
  if (state.value.phase === 'releasing') sound.play('drop');
  if (state.value.phase === 'returning' && state.value.fallWasSlip) sound.play('slip');
}

function receiveFrame(next:PhysicalState) {
  const previous=state.value;
  state.value=next;
  sound.enabled=next.progress.settings.sound;
  transitionAudio(previous.phase);
  if(!previous.heldId&&next.heldId)sound.play('lift');
  if(!previous.loading&&previous.progress!==next.progress)persist();
  if(next.result&&next.result!==previous.result) {
    direction=0;dragging=false;
    if(next.result.outcome==='catch') {
      sound.play('catch');returnFocus=primary.value;
      void nextTick(()=>dialog.value?.querySelector<HTMLButtonElement>('button')?.focus());
    } else void nextTick(()=>primary.value?.focus({preventScroll:true}));
  }
}
function frame(now:number) {
  const dt=lastTime?Math.min((now-lastTime)/1000,.05):0;
  lastTime=now;
  if(direction&&ready.value&&!document.hidden)board.value?.move(direction,dt);
  animation=requestAnimationFrame(frame);
}

function unlock() { sound.unlock(); }
function pressGrab() {
  if (activeModal.value) return;
  unlock(); direction = 0; dragging = false;
  if (canRetry.value) { board.value?.nextRound(); sound.play('tap'); return; }
  if (!ready.value) return;
  board.value?.grab();
  sound.play('tap');
}
function anotherRound() {
  unlock(); sound.play('tap');
  board.value?.nextRound();
  void nextTick(() => primary.value?.focus());
}
function stageAim(event: PointerEvent) {
  if (!ready.value || !stage.value) return;
  const bounds = stage.value.getBoundingClientRect();
  board.value?.aimAt((event.clientX - bounds.left) / bounds.width * WORLD.width);
}
function startAim(event: PointerEvent) {
  if (!ready.value) return;
  unlock(); dragging = true; direction = 0;
  stage.value?.setPointerCapture(event.pointerId);
  stageAim(event);
}
function dragAim(event: PointerEvent) { if (dragging) stageAim(event); }
function stopAim() { dragging = false; }
function startMove(value: number, event: PointerEvent) {
  if (!ready.value) return;
  unlock(); direction = value; dragging = false;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  board.value?.move(value, .05);
}
function stopInput() { direction = 0; dragging = false; }

function openModal(modal: 'collection' | 'settings') {
  stopInput(); unlock(); sound.play('tap');
  returnFocus = document.activeElement as HTMLElement;
  activeModal.value = modal;
  void nextTick(() => dialog.value?.querySelector<HTMLButtonElement>('button')?.focus());
}
function closeModal() {
  activeModal.value = null;
  void nextTick(() => returnFocus?.focus());
}
function toggleSetting(key:'sound'|'assist') {
  board.value?.toggleSetting(key);
  if(key==='sound'&&!state.value.progress.settings.sound) {unlock();sound.enabled=true;sound.play('tap');}
}
function nudge(value:number) { if(ready.value)board.value?.aimAt(state.value.claw.x+value); }

function keyDown(event: KeyboardEvent) {
  if (activeModal.value || celebrating.value) {
    if (event.key === 'Escape' && activeModal.value) closeModal();
    if (event.key === 'Tab' && dialog.value) {
      const focusable = [...dialog.value.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]')];
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault(); unlock(); direction = event.key === 'ArrowLeft' ? -1 : 1;
  } else if ((event.key === ' ' || event.key === 'Enter') && !(event.target instanceof HTMLButtonElement) && !event.repeat) {
    event.preventDefault(); pressGrab();
  }
}
function keyUp(event: KeyboardEvent) {
  if ((event.key === 'ArrowLeft' && direction === -1) || (event.key === 'ArrowRight' && direction === 1)) direction = 0;
}
function visibilityChanged() { stopInput(); lastTime = 0; }

onMounted(() => {
  animation = requestAnimationFrame(frame);
  window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', stopInput);
  document.addEventListener('visibilitychange', visibilityChanged);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(animation); sound.dispose();
  window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp);
  window.removeEventListener('blur', stopInput);
  document.removeEventListener('visibilitychange', visibilityChanged);
});
</script>

<template>
  <main class="arcade-page">
    <div class="ambient-cloud cloud-one" aria-hidden="true"></div>
    <div class="ambient-cloud cloud-two" aria-hidden="true"></div>
    <div class="ambient-star star-one" aria-hidden="true">✦</div>
    <div class="ambient-star star-two" aria-hidden="true">✧</div>

    <div class="game-shell" :inert="activeModal || celebrating ? true : undefined">
      <header class="topbar">
        <div class="little-note"><span class="note-star">✦</span><span>きょうは どのこに<br><strong>であえるかな？</strong></span></div>
        <h1 class="brand"><ArtSprite kind="marquee" width="100%" height="100%" /><span class="sr-only">ぽこぽこキャッチャー</span></h1>
        <nav class="utility" aria-label="ゲームのメニュー">
          <button class="icon-button sound-button" @click="toggleSetting('sound')" :aria-label="state.progress.settings.sound ? '音を消す' : '音を出す'" :aria-pressed="state.progress.settings.sound"><UiIcon :name="state.progress.settings.sound ? 'sound' : 'mute'" /></button>
          <button class="icon-button" @click="openModal('settings')" aria-label="あそびの設定"><UiIcon name="settings" /></button>
        </nav>
      </header>

      <section class="cabinet" aria-label="UFOキャッチャー">
        <div class="cabinet-top"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
        <div class="stage-wrap">
          <div class="stage-message" :class="{ 'message-oops': canRetry }" role="status" aria-live="polite"><span aria-hidden="true">{{ canRetry ? '◌' : '✦' }}</span>{{ message }}</div>
          <div class="stage-art">
          <svg ref="stage" class="play-stage" viewBox="0 0 1000 500" role="img" aria-label="左側に向きの違うぬいぐるみの山、右端に取り出し穴。アームは穴の上からスタートします。タッチした位置や左右ボタンで、自分で狙いを合わせます。" @pointerdown.prevent="startAim" @pointermove="dragAim" @pointerup="stopAim" @pointercancel="stopAim" @lostpointercapture="stopAim">
            <defs>
              <pattern id="soft-dots" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="17" cy="17" r="3.1" fill="#eebf93" opacity=".36" /></pattern>
              <linearGradient id="backdrop" x2="0" y2="1"><stop stop-color="#fff7db" /><stop offset="1" stop-color="#ffeac3" /></linearGradient>
              <linearGradient id="chute-dark" x2="0" y2="1"><stop stop-color="#62463d" /><stop offset="1" stop-color="#9b6956" /></linearGradient>
              <clipPath id="cabinet-clip"><rect x="0" y="0" width="1000" height="500" rx="23" /></clipPath>
            </defs>
            <g clip-path="url(#cabinet-clip)">
              <rect width="1000" height="500" fill="url(#backdrop)" />
              <rect width="1000" height="445" fill="url(#soft-dots)" />
              <path d="M10 310Q80 284 147 308T285 304T415 316T555 302T700 310T850 303T1000 312V455H0Z" fill="#f4dba6" opacity=".35" />
              <g class="wall-sparkles" fill="#e9b876" opacity=".55"><path d="m90 174 5 13 13 5-13 5-5 13-5-13-13-5 13-5Z"/><path d="m755 108 5 12 12 5-12 5-5 12-5-12-12-5 12-5Z"/><path d="m493 230 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z"/></g>
              <path d="M0 28H1000" stroke="#815844" stroke-width="9" /><path d="M0 25H1000" stroke="#d2c3a5" stroke-width="5" />
              <g class="goal-guide" :transform="`translate(${CHUTE_SCREEN.center-900} 0)`" aria-hidden="true">
                <path d="M820 221q80-17 160 0l-4 48q-76-12-152 0Z" fill="#fffdf0" stroke="#b99270" stroke-width="2.5" />
                <text x="900" y="252" text-anchor="middle" fill="#8b6349" font-size="17" font-weight="800">ここに おとそう</text>
                <path class="goal-arrow" d="M900 284v32m-14-13 14 14 14-14" fill="none" stroke="#e6a86d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
              </g>

              <path :d="`M0 437Q105 423 203 438T414 438T620 438T${CHUTE_SCREEN.left-6} 437V500H0Z`" fill="#bcdcc6" stroke="#92704d" stroke-width="4" />
              <path :d="`M0 455Q120 445 220 458T440 458T650 457T${CHUTE_SCREEN.left-6} 455`" fill="none" stroke="#e3edcd" stroke-width="11" />
              <ChuteArt layer="back" />
              <path d="M21 55v350M979 55v320" stroke="#fffdf5" opacity=".65" stroke-width="9" stroke-linecap="round" />
            </g>
          </svg>
          <CatcherStage ref="board" :progress="loaded.progress" :paused="!!activeModal || celebrating" @frame="receiveFrame" @error="boardError=$event" />
          <svg class="stage-front" viewBox="0 0 1000 500" aria-hidden="true">
            <ChuteArt layer="front" />
            <path d="M21 55v350M979 55v320" stroke="#fffdf5" opacity=".65" stroke-width="9" stroke-linecap="round" />
          </svg>
          </div>
        </div>

        <div class="control-deck">
          <div class="control-note"><UiIcon name="hand" :size="28" /><span>タッチや やじるしで<br><strong>じぶんで ねらおう</strong></span></div>
          <div class="play-controls">
            <button class="move-button" :disabled="!ready" aria-label="アームを左へ動かす" @pointerdown.prevent="startMove(-1, $event)" @pointerup="stopInput" @pointercancel="stopInput" @lostpointercapture="stopInput" @click="($event.detail === 0) && nudge(-60)"><UiIcon name="left" :size="35" /></button>
            <button ref="primary" class="grab-button" :class="{ 'is-busy': busy, 'is-retry': canRetry }" :disabled="busy" @click="pressGrab"><span class="grab-spark">✦</span><span>{{ buttonText }}</span><span class="grab-spark">✦</span></button>
            <button class="move-button" :disabled="!ready" aria-label="アームを右へ動かす" @pointerdown.prevent="startMove(1, $event)" @pointerup="stopInput" @pointercancel="stopInput" @lostpointercapture="stopInput" @click="($event.detail === 0) && nudge(60)"><UiIcon name="right" :size="35" /></button>
          </div>
          <button class="collection-shortcut" @click="openModal('collection')"><UiIcon name="book" :size="26" /><span>なかま<span class="collection-number">{{ completed }}<small> / {{ TOYS.length }}</small></span></span></button>
        </div>
        <div class="cabinet-foot"><i></i><span>POKO POKO TOY CLUB</span><i></i></div>
      </section>

      <section class="friend-shelf" aria-label="あつめたなかま">
        <div class="shelf-heading"><UiIcon name="heart" :size="20" /><span>あつめた<br><strong>なかまたち</strong></span></div>
        <button v-for="toy in TOYS" :key="toy.kind" class="friend-chip" :class="{ collected: state.progress.collection[toy.kind] > 0 }" @click="openModal('collection')" :aria-label="`${toy.name}、${state.progress.collection[toy.kind]}こ獲得。コレクションをひらく`">
          <ArtSprite :kind="toy.kind" width="58" height="58" /><span>{{ toy.name }}<small>{{ state.progress.collection[toy.kind] ? 'なかまに なったよ！' : 'まってるよ' }}</small></span><span class="friend-check" v-if="state.progress.collection[toy.kind]"><UiIcon name="check" :size="13" /></span>
        </button>
      </section>
      <p class="rotate-hint">タブレットを よこにすると、ひろびろ あそべるよ</p>
      <p class="save-notice" v-if="storageNotice" role="status">{{ storageNotice }}</p>
      <p class="keyboard-hint">← → キーで いどう　・　スペースで つかむ <span v-if="state.progress.settings.assist">　✦ やさしいモード</span></p>
    </div>

    <div class="modal-backdrop" v-if="celebrating && !activeModal">
      <section ref="dialog" class="celebration-card" role="dialog" aria-modal="true" aria-labelledby="win-title">
        <div class="confetti" aria-hidden="true"><i v-for="(style, i) in confetti" :key="i" :style="style"></i></div>
        <span class="celebration-eyebrow">{{ firstOfKind ? 'あたらしい なかま！' : 'また あえたね！' }}</span>
        <h2 id="win-title">とれたー！</h2>
        <div class="prize-spotlight"><span class="prize-spark one">✦</span><ArtSprite v-if="wonToy" :kind="wonToy.kind" width="215" height="205" /><span class="prize-spark two">✧</span></div>
        <h3>{{ wonToy?.name }}</h3>
        <p>{{ completed === TOYS.length ? 'みんな そろったね！ また あそぼう！' : wonToy?.description }}</p>
        <div class="collection-progress" :aria-label="`コレクション${completed}種類`"><span v-for="i in TOYS.length" :key="i" :class="{ filled: i <= completed }">★</span></div>
        <button class="primary-action" @click="anotherRound">もういっかい あそぶ <UiIcon name="right" :size="23" /></button>
      </section>
    </div>

    <div class="modal-backdrop" v-if="activeModal" @pointerdown.self="closeModal">
      <section ref="dialog" class="info-card" :class="{ 'collection-card': activeModal === 'collection' }" role="dialog" aria-modal="true" :aria-labelledby="activeModal === 'collection' ? 'collection-title' : 'settings-title'">
        <button class="icon-button modal-close" @click="closeModal" aria-label="とじる"><UiIcon name="close" /></button>
        <template v-if="activeModal === 'collection'">
          <span class="eyebrow">POKO POKO FRIENDS</span><h2 id="collection-title">なかまの おへや</h2><p class="modal-intro">{{ completed === TOYS.length ? 'みんな あつまったね。なかよく あそぼう！' : `${completed} / ${TOYS.length} しゅるいの なかまに であったよ` }}</p>
          <div class="collection-grid"><article v-for="toy in TOYS" :key="toy.kind" class="friend-card" :class="{ waiting: !state.progress.collection[toy.kind] }" :style="{ '--friend-color': toy.color }"><div class="friend-art"><ArtSprite :kind="toy.kind" width="150" height="140" /></div><h3>{{ toy.name }}</h3><p>{{ toy.description }}</p><span class="friend-count">{{ state.progress.collection[toy.kind] ? `${state.progress.collection[toy.kind]} こ あつめたよ` : 'キャッチして あいにきてね' }}</span></article></div>
          <button class="primary-action" @click="closeModal">あそびに もどる <UiIcon name="right" :size="22" /></button>
        </template>
        <template v-else>
          <span class="eyebrow">おとなのかたへ</span><h2 id="settings-title">あそびの せってい</h2><p class="modal-intro">お子さまに合わせて、遊びやすく。</p>
          <div class="setting-row"><div><h3>おと</h3><p>つかんだ時や、とれた時に音が鳴ります。</p></div><button class="toggle" :class="{ on: state.progress.settings.sound }" role="switch" :aria-checked="state.progress.settings.sound" aria-label="音" @click="toggleSetting('sound')"><span></span><b>{{ state.progress.settings.sound ? 'ON' : 'OFF' }}</b></button></div>
          <div class="setting-row"><div><h3>やさしいモード</h3><p>ねらいと指の力を補助し、ゆっくり運びます。</p></div><button class="toggle" :class="{ on: state.progress.settings.assist }" role="switch" :aria-checked="state.progress.settings.assist" aria-label="やさしいモード" @click="toggleSetting('assist')"><span></span><b>{{ state.progress.settings.assist ? 'ON' : 'OFF' }}</b></button></div>
          <div class="parent-note"><UiIcon name="star" :size="23" /><p>穴の上からアームを動かし、自分で狙いを合わせます。つかむ位置や運ぶ時の揺れによって、途中で滑り落ちます。右端の穴に落とせたら、なかま入りです。</p></div><p class="storage-explanation">コレクションは、このブラウザに自動で保存されます。</p><p v-if="storageNotice" class="save-notice">{{ storageNotice }}</p>
          <button class="primary-action" @click="closeModal">あそびに もどる <UiIcon name="right" :size="22" /></button>
        </template>
      </section>
    </div>
  </main>
</template>

<style scoped>
.stage-art{position:relative}
.stage-front{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}
.stage-message{z-index:3}
.friend-shelf{grid-template-columns:repeat(4,minmax(0,1fr))}
.shelf-heading{display:none}
.friend-chip{min-width:0}
.friend-chip>span:not(.friend-check){overflow-wrap:anywhere}
.friend-card h3{white-space:normal;min-height:2.6em;font-size:12px}
.collection-progress{font-size:clamp(16px,3vw,25px)}
.grab-button{white-space:nowrap;font-size:clamp(15px,2.6vw,24px)}
@media(min-width:1000px) and (max-height:850px){
  .game-shell{width:min(1060px,calc((100dvh - 354px)*2))}
}
</style>
