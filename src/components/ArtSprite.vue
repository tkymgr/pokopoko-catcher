<script setup lang="ts">
import { computed } from 'vue';
import type { ToyKind } from '../game/types.ts';

type ArtKind = ToyKind | 'whale' | 'marquee';
type SvgLength = number | string;

const props = withDefaults(defineProps<{
  kind: ArtKind;
  x?: SvgLength;
  y?: SvgLength;
  width?: SvgLength;
  height?: SvgLength;
}>(), { x: 0, y: 0, width: '100%', height: '100%' });

// Original PNG dimensions and visible bounds (alpha >= 128). The files remain
// unchanged; the nested viewport removes transparent margins during rendering.
const art: Record<ArtKind, { width: number; height: number; bounds: readonly number[] }> = {
  rabbit: { width: 1312, height: 1199, bounds: [322, 171, 1060, 1030] },
  bear: { width: 1312, height: 1199, bounds: [279, 72, 1020, 1105] },
  sheep: { width: 1536, height: 1024, bounds: [208, 81, 1317, 963] },
  dragon: { width: 1536, height: 1024, bounds: [146, 149, 1389, 882] },
  'melon-soda-penguin': {width:1199,height:1312,bounds:[246,116,914,1246]},
  'caramel-fox': {width:1312,height:1199,bounds:[296,136,1000,1096]},
  'banana-giraffe': {width:1086,height:1448,bounds:[167,81,919,1389]},
  'dandelion-lion': {width:1312,height:1199,bounds:[261,95,1033,1113]},
  whale: { width: 1752, height: 897, bounds: [269, 125, 1557, 805] },
  marquee: { width: 1902, height: 827, bounds: [15, 17, 1887, 819] },
};

const asset = computed(() => art[props.kind]);
const source = computed(() => `${import.meta.env.BASE_URL}art/${props.kind}.png`);
const viewBox = computed(() => {
  const [left, top, right, bottom] = asset.value.bounds;
  const padding = 6;
  return `${left - padding} ${top - padding} ${right - left + padding * 2} ${bottom - top + padding * 2}`;
});
</script>

<template>
  <svg
    :x="x"
    :y="y"
    :width="width"
    :height="height"
    :viewBox="viewBox"
    preserveAspectRatio="xMidYMid meet"
    overflow="hidden"
    aria-hidden="true"
    focusable="false"
  >
    <image
      :href="source"
      x="0"
      y="0"
      :width="asset.width"
      :height="asset.height"
      preserveAspectRatio="xMidYMid meet"
    />
  </svg>
</template>
