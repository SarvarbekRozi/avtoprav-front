<script setup lang="ts">
const showSnow = ref(false)

onMounted(() => {
  const now = new Date()
  const month = now.getMonth()
  showSnow.value = month === 11 || (month === 0 && now.getDate() <= 7)
})

const flakes = Array.from({ length: 34 }, (_, index) => {
  const duration = 8 + (index % 7)
  return {
    left: `${(index * 37 + 9) % 101}%`,
    '--size': `${6 + (index % 6) * 2}px`,
    '--duration': `${duration}s`,
    '--delay': `${-duration * ((index * 13 % 34) / 34)}s`,
    '--drift': `${(index % 2 ? 1 : -1) * (12 + index % 15)}px`,
  }
})
</script>

<template>
  <div v-if="showSnow" class="snowfall" aria-hidden="true">
    <span v-for="(flake, index) in flakes" :key="index" class="flake" :style="flake">
      {{ index % 3 === 0 ? '❄' : '•' }}
    </span>
  </div>
</template>

<style scoped>
.snowfall {
  position: fixed;
  inset: 0;
  z-index: 20;
  overflow: hidden;
  pointer-events: none;
}

.flake {
  position: absolute;
  top: -20px;
  color: #edfaff;
  font-size: var(--size);
  line-height: 1;
  text-shadow: 0 0 2px #548db9, 0 0 5px #75afda;
  animation: fall var(--duration) var(--delay) linear infinite;
}

@keyframes fall {
  0% { transform: translate3d(0, 0, 0) rotate(0); }
  50% { transform: translate3d(var(--drift), 52dvh, 0) rotate(45deg); }
  100% { transform: translate3d(0, calc(100dvh + 40px), 0) rotate(90deg); }
}

@media (prefers-reduced-motion: reduce) {
  .snowfall { display: none; }
}
</style>
