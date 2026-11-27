<script setup lang="ts">
import { computed } from 'vue';

type ArtKind = 'rabbit' | 'bear' | 'sheep' | 'dragon' | 'whale' | 'marquee';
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
