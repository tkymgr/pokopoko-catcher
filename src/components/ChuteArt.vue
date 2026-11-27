<script setup lang="ts">
import { CHUTE_SCREEN } from '../physics/contracts.ts';
defineProps<{layer:'back'|'front'}>();
const {left,right,center}=CHUTE_SCREEN;
const width=right-left;
</script>
<template>
  <g v-if="layer==='back'" aria-hidden="true">
    <rect :x="left-4" y="437" :width="width+8" height="63" fill="#e9bb88" stroke="#92704d" stroke-width="4" />
    <ellipse :cx="center" cy="437" :rx="width/2-5" ry="24" fill="url(#chute-dark)" stroke="#754a35" stroke-width="7" />
    <ellipse :cx="center" cy="433" :rx="width/2" ry="26" fill="none" stroke="#f7d371" stroke-width="8" />
    <path :d="`M${left+7} 430q${width/2-7}-36 ${width-14} 0`" fill="none" stroke="#fff3b7" stroke-width="4" />
  </g>
  <g v-else aria-hidden="true">
    <path :d="`M${left-4} 459H1000V500H${left-4}Z`" fill="#e9bb88" />
    <path :d="`M${left-1} 442q${width/2+1} 43 ${width+2} 0v17q-${width/2+1} 39-${width+2} 0Z`" fill="#f6d27d" stroke="#754a35" stroke-width="4" />
    <path :d="`M${left+11} 449q${width/2-11} 30 ${width-22} 0`" fill="none" stroke="#ffedb2" stroke-width="4" />
    <text :x="center" y="488" text-anchor="middle" fill="#805740" font-size="17" font-weight="900" letter-spacing="2">GET!</text>
  </g>
</template>
