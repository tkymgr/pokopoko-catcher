<script setup lang="ts">
withDefaults(defineProps<{ name: string; size?: number }>(), { size: 24 });
const paths: Record<string, string> = {
  left: 'M15 5 7 12l8 7M8 12h13',
  right: 'm9 5 8 7-8 7M16 12H3',
  down: 'm5 13 7 7 7-7M12 3v16',
  close: 'm6 6 12 12M18 6 6 18',
  sound: 'M4 9h4l5-4v14l-5-4H4ZM17 8q4 4 0 8M20 5q7 7 0 14',
  mute: 'M4 9h4l5-4v14l-5-4H4ZM17 9l5 6m0-6-5 6',
  book: 'M12 5Q7 2 3 4v16q5-2 9 0 4-2 9 0V4q-4-2-9 1Zm0 0v15',
  settings: 'M10 3h4l1 3 3-1 3 3-2 3 2 3-3 3-3-1-1 3h-4l-1-3-3 1-3-3 2-3-2-3 3-3 3 1ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
  star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  heart: 'M12 20 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',
  check: 'm5 12 4 4L19 6',
  hand: 'M8 12V5a2 2 0 0 1 4 0v6-3a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v7q0 5-6 5h-1q-3 0-5-3l-4-6q-1-3 2-3Z',
};
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name] || paths.star" /></svg>
</template>
