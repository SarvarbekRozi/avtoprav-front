<script setup lang="ts">
// Hajmli (yaltiroq) doira ichidagi Lucide ikonka — bellashuv sahifalarida
// emoji o'rniga. Ranglar ataylab qo'lda tanlangan: yorug' va qorong'i
// rejimda ham bir xil ko'rinadi (fon to'yingan, ikonka oq).
type GlossTone = 'blue' | 'orange' | 'green' | 'violet' | 'sky' | 'rose' | 'gold' | 'slate'

const props = withDefaults(defineProps<{
  icon: string
  tone?: GlossTone
  size?: number
}>(), {
  tone: 'blue',
  size: 48,
})

const TONES: Record<GlossTone, [string, string, string]> = {
  blue:   ['#9cc2ff', '#4f86ff', '#2e5ef0'],
  orange: ['#ffd38a', '#ffa23d', '#f07a12'],
  green:  ['#8ff0c4', '#2fd08f', '#0ea371'],
  violet: ['#d6c2ff', '#9b74ff', '#6c43f0'],
  sky:    ['#a8e4ff', '#43b8f5', '#1590d8'],
  rose:   ['#ffb3c4', '#ff6f8e', '#e83e66'],
  gold:   ['#ffe9a3', '#ffc53d', '#e99a0b'],
  slate:  ['#d5dbea', '#98a3bf', '#6b7695'],
}

const style = computed(() => {
  const [hi, mid, lo] = TONES[props.tone]
  return {
    width: `${props.size}px`,
    height: `${props.size}px`,
    background: `radial-gradient(circle at 32% 26%, ${hi} 0%, ${mid} 52%, ${lo} 100%)`,
    boxShadow: `inset 0 2px 3px rgba(255,255,255,.55), inset 0 -3px 6px rgba(0,0,0,.12), 0 8px 18px -8px ${lo}`,
  }
})
</script>

<template>
  <span class="gloss-icon" :style="style" aria-hidden="true">
    <AppIcon :name="icon" :size="Math.round(size * 0.46)" />
  </span>
</template>

<style scoped>
.gloss-icon {
  flex-shrink: 0; display: inline-grid; place-items: center;
  border-radius: 9999px; color: #fff;
}
.gloss-icon :deep(svg) { filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.18)); }
</style>
