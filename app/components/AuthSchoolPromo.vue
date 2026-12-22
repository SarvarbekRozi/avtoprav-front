<script setup lang="ts">
/**
 * Kirish va ro'yxatdan o'tish sahifalarida avtomaktab egasiga taklif:
 * avtomaktab sifatida ro'yxatdan o'tish (hisob + kabinet) yoki batafsil.
 */
import type { RouteLocationRaw } from 'vue-router'

withDefaults(defineProps<{ to?: RouteLocationRaw }>(), {
  to: () => ({ path: '/register', query: { as: 'school', redirect: '/avtomaktab' } }),
})

const i18n = useI18n()
</script>

<template>
  <aside class="promo">
    <span class="promo-icon"><AppIcon name="graduation" :size="20" /></span>
    <div class="min-w-0">
      <p class="promo-title">{{ i18n.t({ uz: 'Avtomaktabingiz bormi?', kr: 'Автомактабингиз борми?' }) }}</p>
      <p class="promo-text">
        {{ i18n.t({
          uz: 'O\'quvchilaringizga Premium oching va imtihonga kim tayyor ekanini bitta kabinetda kuzating.',
          kr: 'Ўқувчиларингизга Премиум очинг ва имтиҳонга ким тайёр эканини битта кабинетда кузатинг.',
        }) }}
      </p>
      <div class="promo-links">
        <NuxtLink :to="to" class="promo-main">
          {{ i18n.t({ uz: 'Avtomaktab sifatida ro\'yxatdan o\'tish', kr: 'Автомактаб сифатида рўйхатдан ўтиш' }) }}
          <AppIcon name="arrow" :size="15" />
        </NuxtLink>
        <NuxtLink to="/avtomaktablar" class="promo-more">{{ i18n.t({ uz: 'Batafsil', kr: 'Батафсил' }) }}</NuxtLink>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.promo {
  display: flex;
  gap: 0.9rem;
  padding: 1.1rem 1.2rem;
  border-radius: 1rem;
  border: 1px solid color-mix(in srgb, var(--primary) 28%, transparent);
  background: color-mix(in srgb, var(--primary-soft) 70%, var(--surface));
}
.promo-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.75rem;
  color: var(--primary-contrast);
  background: var(--primary-strong);
}
.promo-title { font-size: 0.9375rem; font-weight: 700; color: var(--text-1); }
.promo-text { margin-top: 0.2rem; font-size: 0.8125rem; line-height: 1.5; color: var(--text-3); }
.promo-links { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 1rem; margin-top: 0.7rem; }
.promo-main {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--primary-ink);
}
.promo-main:hover, .promo-more:hover { text-decoration: underline; }
.promo-more { font-size: 0.875rem; font-weight: 600; color: var(--text-3); }
</style>
