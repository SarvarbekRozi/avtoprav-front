<script setup lang="ts">
// Bosh sahifadagi "Bellashuv" kartasi. Rejimlar qatoriga 9-plitka qilib
// qo'yilmadi: u ish stolida 8 ustunli to'rni buzardi, ustiga bu — yangi va
// ijtimoiy rejim, ko'zga alohida tashlanishi kerak.
const i18n = useI18n()
const auth = useAuthStore()
</script>

<template>
  <NuxtLink to="/bellashuv" class="duel-cta group">
    <span class="duel-cta-icon" aria-hidden="true"><AppIcon name="swords" :size="22" /></span>
    <span class="flex-1 min-w-0">
      <span class="flex items-center gap-2">
        <span class="font-bold text-base sm:text-lg">{{ i18n.t({ uz: 'Bellashuv', kr: 'Беллашув' }) }}</span>
        <span class="rounded-full px-2 py-0.5 text-2xs font-semibold" style="background: rgba(255,255,255,.2);">{{ i18n.t({ uz: 'Yangi', kr: 'Янги' }) }}</span>
      </span>
      <span class="block text-sm opacity-90 truncate">
        {{ i18n.t({ uz: 'Onlayn raqib bilan test — kim ko\'p topadi?', kr: 'Онлайн рақиб билан тест — ким кўп топади?' }) }}
      </span>
    </span>
    <span v-if="auth.user?.duel_trophies" class="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums">
      <img src="/images/duel/trophy.webp" alt="" class="w-5 h-auto"> {{ auth.user.duel_trophies }}
    </span>
    <span class="duel-cta-btn">
      {{ i18n.t({ uz: 'O\'ynash', kr: 'Ўйнаш' }) }}
      <AppIcon name="arrow" :size="16" class="transition-transform group-hover:translate-x-0.5" />
    </span>
  </NuxtLink>
</template>

<style scoped>
.duel-cta {
  display: flex; align-items: center; gap: 0.875rem;
  padding: 0.875rem 1rem; border-radius: 1.125rem; color: #fff;
  background: linear-gradient(118deg, #2453e4 0%, #3360f2 45%, #7a5cf4 100%); box-shadow: var(--shadow-card);
  transition: transform 0.15s, box-shadow 0.15s;
}
.duel-cta:hover { box-shadow: var(--shadow-lift); }
.duel-cta:active { transform: scale(0.99); }
.duel-cta-icon {
  flex-shrink: 0; width: 2.75rem; height: 2.75rem; border-radius: 0.875rem;
  display: grid; place-items: center;
  background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.22);
}
.duel-cta-btn {
  flex-shrink: 0; display: inline-flex; align-items: center; gap: 0.25rem;
  height: 2.25rem; padding: 0 0.875rem; border-radius: 0.75rem;
  background: #fff; color: #3448ae; font-weight: 700; font-size: 0.875rem;
}
</style>
