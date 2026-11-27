<script setup lang="ts">
import { computed } from 'vue';
import ArtSprite from './ArtSprite.vue';

const props = withDefaults(defineProps<{
  x: number;
  y: number;
  open: number;
  /** Gentle visual sway in degrees around the whale's center. */
  sway?: number;
}>(), { sway: 0 });

const openness = computed(() => Math.max(0, Math.min(1, props.open)));
const tipX = computed(() => 25 + 53 * openness.value);
const armPath = computed(() => {
  const spread = openness.value;
  return `M 45 22 C ${58 + 22 * spread} 43, ${68 + 34 * spread} 71, ${tipX.value} 100`;
});
const tipTilt = computed(() => -12 + 24 * openness.value);
const transform = computed(() => `translate(${props.x} ${props.y}) rotate(${props.sway})`);
</script>

<template>
  <g :transform="transform" aria-hidden="true" pointer-events="none">
    <g v-for="side in [-1, 1]" :key="side" :transform="`scale(${side} 1)`">
      <path
        :d="armPath"
        fill="none"
        stroke="#63351f"
        stroke-width="23"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        :d="armPath"
        fill="none"
        stroke="#fff2ce"
        stroke-width="14"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        :d="armPath"
        fill="none"
        stroke="#fffaf0"
        stroke-width="3"
        stroke-linecap="round"
        opacity="0.7"
      />

      <g :transform="`translate(${tipX} 100) rotate(${tipTilt})`">
        <path
          d="M -8 -8 C -11 -5 -10 0 -7 3 L -12 5 C -17 7 -15 12 -10 14 C -4 18 5 14 10 9 C 14 5 13 -1 9 -7 L 5 -10 C 1 -13 -5 -12 -8 -8 Z"
          fill="#f5aabd"
          stroke="#63351f"
          stroke-width="4.5"
          stroke-linejoin="round"
        />
        <path d="M -4 -5 C -1 -7 4 -4 6 -1" fill="none" stroke="#ffd8e0" stroke-width="4" stroke-linecap="round" />
        <path d="M -8 5 Q -4 4 -2 7" fill="none" stroke="#d9829e" stroke-width="2.5" stroke-linecap="round" />
      </g>

    </g>

    <ArtSprite kind="whale" :x="-90" :y="-47.5" :width="180" :height="95" />
    <g v-for="side in [-1, 1]" :key="`joint-${side}`" :transform="`scale(${side} 1)`">
      <circle cx="45" cy="22" r="11" fill="#cdb6e7" stroke="#63351f" stroke-width="4.5" />
      <path d="M 40 18 Q 44 14 48 18" fill="none" stroke="#efe4ff" stroke-width="3" stroke-linecap="round" />
    </g>
  </g>
</template>
