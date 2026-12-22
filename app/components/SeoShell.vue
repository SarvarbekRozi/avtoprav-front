<script setup lang="ts">
/**
 * Ochiq /savollar sahifalarining qobig'i: yuqori panel, "non bo'lagi"
 * (breadcrumb), pastki havolalar. Ilovaning sidebar'li layoutidan tashqarida
 * (`layout: false`) — mehmon hisobi yaratilmaydi, bot to'liq matnni ko'radi.
 */
const props = defineProps<{
  /** Oxirgisi — joriy sahifa (havolasiz). `to` lotin manzil, /kr siz. */
  crumbs: { label: string, to?: string }[]
}>()

const { lang, t, to, basePath } = useSeoLang()
const theme = useTheme()

const themeLabel = computed(() => theme.isDark.value
  ? t('Yorug\' rejim', 'Ёруғ режим')
  : t('Qorong\'i rejim', 'Қоронғи режим'))

const home = computed(() => ({ label: t('Bosh sahifa', 'Бош саҳифа'), to: '/' }))

useHead(() => ({
  script: [{
    key: 'seo-breadcrumb',
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': [home.value, ...props.crumbs].map((c, i) => ({
        '@type': 'ListItem',
        'position': i + 1,
        'name': c.label,
        ...(c.to ? { item: `${SEO_SITE}${c.to === '/' ? '/' : to(c.to)}` } : {}),
      })),
    }).replace(/</g, '\\u003c'),
  }],
}))
</script>

<template>
  <div class="seo">
    <header class="top">
      <div class="wrap top-in">
        <NuxtLink to="/" class="brand">
          <img src="/logo-mark.svg" alt="" aria-hidden="true" width="32" height="32">
          <span>Avtoprav</span>
        </NuxtLink>
        <nav class="top-nav" :aria-label="t('Asosiy bo\'limlar', 'Асосий бўлимлар')">
          <NuxtLink :to="to('/savollar')" class="top-link hide-sm">{{ t('Savollar', 'Саволлар') }}</NuxtLink>
          <NuxtLink :to="`${to('/savollar')}#biletlar`" class="top-link hide-sm">{{ t('Biletlar', 'Билетлар') }}</NuxtLink>
          <NuxtLink to="/belgilar" class="top-link hide-sm">{{ t('Yo\'l belgilari', 'Йўл белгилари') }}</NuxtLink>
          <div class="seg" role="group" :aria-label="t('Yozuv', 'Ёзув')">
            <NuxtLink :to="to(basePath, 'uz')" :aria-current="lang === 'uz' ? 'true' : undefined" hreflang="uz">Lot</NuxtLink>
            <NuxtLink :to="to(basePath, 'kr')" :aria-current="lang === 'kr' ? 'true' : undefined" hreflang="uz-Cyrl">Кир</NuxtLink>
          </div>
          <button type="button" class="icon-btn" :title="themeLabel" :aria-label="themeLabel" @click="theme.toggle()">
            <AppIcon :name="theme.isDark.value ? 'sun' : 'moon'" :size="17" />
          </button>
          <NuxtLink to="/" class="btn-brand top-cta">{{ t('Testni boshlash', 'Тестни бошлаш') }}</NuxtLink>
        </nav>
      </div>
    </header>

    <main class="wrap main">
      <nav class="crumbs" :aria-label="t('Joylashuv', 'Жойлашув')">
        <ol>
          <li><NuxtLink :to="home.to">{{ home.label }}</NuxtLink></li>
          <li v-for="(c, i) in crumbs" :key="i">
            <AppIcon name="chev-r" :size="13" class="sep" />
            <NuxtLink v-if="c.to" :to="to(c.to)">{{ c.label }}</NuxtLink>
            <span v-else aria-current="page">{{ c.label }}</span>
          </li>
        </ol>
      </nav>

      <slot />
    </main>

    <footer class="foot">
      <div class="wrap foot-in">
        <div class="foot-brand">
          <b>Avtoprav</b>
          <p>{{ t(
            'O\'zbekiston yo\'l harakati qoidalari (YHQ) bo\'yicha imtihon savollari, biletlar va onlayn testlar. Haydovchilik guvohnomasi (prava) imtihoniga bepul tayyorlaning.',
            'Ўзбекистон йўл ҳаракати қоидалари (ЙҲҚ) бўйича имтиҳон саволлари, билетлар ва онлайн тестлар. Ҳайдовчилик гувоҳномаси (права) имтиҳонига бепул тайёрланинг.',
          ) }}</p>
        </div>
        <nav class="foot-links" :aria-label="t('Sayt bo\'limlari', 'Сайт бўлимлари')">
          <NuxtLink :to="to('/savollar')">{{ t('Imtihon savollari', 'Имтиҳон саволлари') }}</NuxtLink>
          <NuxtLink :to="to('/savollar/bilet/1')">{{ t('1-bilet', '1-билет') }}</NuxtLink>
          <NuxtLink to="/belgilar">{{ t('Yo\'l belgilari', 'Йўл белгилари') }}</NuxtLink>
          <NuxtLink to="/avtomaktablar">{{ t('Avtomaktablar uchun', 'Автомактаблар учун') }}</NuxtLink>
          <a href="https://t.me/avtoprav_uz" target="_blank" rel="noopener">Telegram</a>
        </nav>
        <p class="foot-note">
          {{ t(
            'Savollar YHQ (Vazirlar Mahkamasining 2022-yil 12-apreldagi 172-son qarori) asosida.',
            'Саволлар ЙҲҚ (Вазирлар Маҳкамасининг 2022 йил 12 апрелдаги 172-сон қарори) асосида.',
          ) }}
          © {{ new Date().getFullYear() }} Avtoprav
        </p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.seo { min-height: 100vh; display: flex; flex-direction: column; background: var(--canvas); color: var(--text-1); }
.wrap { width: 100%; max-width: 1080px; margin: 0 auto; padding: 0 1.25rem; }
@media (min-width: 768px) { .wrap { padding: 0 2rem; } }

.top { position: sticky; top: 0; z-index: 30; background: color-mix(in srgb, var(--canvas) 86%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--divider); }
.top-in { display: flex; align-items: center; justify-content: space-between; gap: 1rem; height: 3.75rem; }
.brand { display: inline-flex; align-items: center; gap: 0.55rem; font-size: 1.15rem; font-weight: 800; letter-spacing: -0.025em; color: var(--text-1); }
.brand img { border-radius: 8px; }
.top-nav { display: flex; align-items: center; gap: 0.4rem; }
.top-link { padding: 0.45rem 0.65rem; border-radius: 0.6rem; font-size: 0.9rem; font-weight: 600; color: var(--text-2); white-space: nowrap; }
.top-link:hover, .top-link.router-link-exact-active { background: var(--surface-inset); color: var(--text-1); }
@media (max-width: 820px) { .hide-sm { display: none; } }
.seg { display: flex; padding: 0.15rem; border-radius: 0.6rem; background: var(--surface-inset); }
.seg a { padding: 0.35rem 0.5rem; border-radius: 0.45rem; font-size: 0.75rem; font-weight: 600; color: var(--text-3); }
.seg a[aria-current="true"] { background: var(--surface); color: var(--text-1); box-shadow: var(--shadow-soft); }
.icon-btn { display: grid; place-items: center; width: 2.15rem; height: 2.15rem; border-radius: 0.6rem; color: var(--text-3); background: var(--surface-inset); }
.top-cta { height: 2.25rem; padding: 0 0.9rem; font-size: 0.875rem; font-weight: 700; border-radius: 0.65rem; white-space: nowrap; }
@media (max-width: 420px) { .top-cta { display: none; } }

.main { flex: 1; padding-top: 1.25rem; padding-bottom: 3.5rem; }
.crumbs ol { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; font-size: 0.8125rem; color: var(--text-3); }
.crumbs li { display: inline-flex; align-items: center; gap: 0.25rem; min-width: 0; }
.crumbs a:hover { color: var(--text-1); text-decoration: underline; }
.crumbs span[aria-current] { color: var(--text-2); max-width: 22rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sep { color: var(--text-4); }

.foot { border-top: 1px solid var(--divider); background: var(--surface); }
.foot-in { display: grid; gap: 1.25rem; padding-top: 2rem; padding-bottom: 2rem; }
@media (min-width: 768px) { .foot-in { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); } }
.foot-brand b { font-size: 1.05rem; }
.foot-brand p { margin-top: 0.4rem; max-width: 30rem; font-size: 0.875rem; line-height: 1.55; color: var(--text-3); }
.foot-links { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0.5rem 1.25rem; font-size: 0.875rem; font-weight: 600; color: var(--text-2); }
.foot-links a:hover { color: var(--text-1); text-decoration: underline; }
.foot-note { grid-column: 1 / -1; font-size: 0.75rem; color: var(--text-4); }
</style>
