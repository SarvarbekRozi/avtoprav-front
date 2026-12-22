<script setup lang="ts">
/**
 * /savollar — barcha imtihon savollari: biletlar va mavzular bo'yicha.
 * Ochiq, SSR. Har bir savol, bilet va mavzu sahifasiga shu yerdan havola bor.
 */
definePageMeta({ layout: false })

const { t, pick, to } = useSeoLang()

const { data, error } = await useFetch('/api/seo/catalog', { key: 'seo-catalog' })
if (error.value || !data.value) {
  throw createError({ statusCode: error.value?.statusCode ?? 503, statusMessage: 'Savollar vaqtincha ochilmadi', fatal: true })
}

const catalog = computed(() => data.value!)
const year = new Date().getFullYear()

useSeoPage({
  path: () => '/savollar',
  title: () => t(`Prava test savollari va javoblari ${year} — YHQ biletlari | Avtoprav`, `Права тест саволлари ва жавоблари ${year} — ЙҲҚ билетлари | Avtoprav`),
  description: () => t(
    `YHQ imtihonining barcha ${catalog.value.questions_total} ta savoli to'g'ri javoblari va izohlari bilan: ${catalog.value.tickets.length} ta bilet va ${catalog.value.topics.length} ta mavzu. Haydovchilik guvohnomasi imtihoniga bepul tayyorlaning.`,
    `ЙҲҚ имтиҳонининг барча ${catalog.value.questions_total} та саволи тўғри жавоблари ва изоҳлари билан: ${catalog.value.tickets.length} та билет ва ${catalog.value.topics.length} та мавзу. Ҳайдовчилик гувоҳномаси имтиҳонига бепул тайёрланинг.`,
  ),
  jsonLd: () => [{
    '@type': 'CollectionPage',
    'name': t('YHQ imtihon savollari va javoblari', 'ЙҲҚ имтиҳон саволлари ва жавоблари'),
    'url': `${SEO_SITE}${to('/savollar')}`,
    'inLanguage': t('uz', 'uz-Cyrl'),
    'isPartOf': { '@id': `${SEO_SITE}/#website` },
  }],
})
</script>

<template>
  <SeoShell :crumbs="[{ label: t('Savollar', 'Саволлар') }]">
    <header class="hero">
      <h1>{{ t(`Prava imtihoni savollari va javoblari ${year}`, `Права имтиҳони саволлари ва жавоблари ${year}`) }}</h1>
      <p>{{ t(
        `Haydovchilik guvohnomasi nazariy imtihonidagi ${catalog.questions_total} ta savol — rasmlari, to'g'ri javoblari va izohlari bilan. Imtihonda 20 ta savol beriladi, ko'pi bilan 2 ta xato qilish mumkin.`,
        `Ҳайдовчилик гувоҳномаси назарий имтиҳонидаги ${catalog.questions_total} та савол — расмлари, тўғри жавоблари ва изоҳлари билан. Имтиҳонда 20 та савол берилади, кўпи билан 2 та хато қилиш мумкин.`,
      ) }}</p>
      <ul class="facts">
        <li><b>{{ catalog.questions_total }}</b><span>{{ t('savol', 'савол') }}</span></li>
        <li><b>{{ catalog.tickets.length }}</b><span>{{ t('bilet', 'билет') }}</span></li>
        <li><b>{{ catalog.topics.length }}</b><span>{{ t('mavzu', 'мавзу') }}</span></li>
      </ul>
    </header>

    <section id="biletlar" class="block">
      <h2>{{ t('Imtihon biletlari', 'Имтиҳон билетлари') }}</h2>
      <p class="lead">{{ t('Har biletda 20 ta savol. Biletni oching — savollar javoblari bilan.', 'Ҳар билетда 20 та савол. Билетни очинг — саволлар жавоблари билан.') }}</p>
      <ul class="tickets">
        <li v-for="tk in catalog.tickets" :key="tk.number">
          <NuxtLink :to="to(`/savollar/bilet/${tk.number}`)">
            <b>{{ tk.number }}</b><span>{{ t('bilet', 'билет') }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section class="block">
      <h2>{{ t('Mavzular bo\'yicha savollar', 'Мавзулар бўйича саволлар') }}</h2>
      <ul class="topics">
        <li v-for="tp in catalog.topics" :key="tp.id">
          <NuxtLink :to="to(`/savollar/mavzu/${tp.id}-${tp.slug}`)">
            <span>{{ pick(tp, 'name') }}</span>
            <small>{{ tp.count }} {{ t('ta savol', 'та савол') }}</small>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section class="block">
      <h2>{{ t('Ko\'p beriladigan savollar', 'Кўп бериладиган саволлар') }}</h2>
      <ul class="sample">
        <li v-for="q in catalog.sample" :key="q.id">
          <NuxtLink :to="to(`/savollar/${q.id}-${q.slug}`)">{{ pick(q, 'text') }}</NuxtLink>
        </li>
      </ul>
    </section>

    <section class="block cta">
      <h2>{{ t('Imtihonni sinab ko\'ring', 'Имтиҳонни синаб кўринг') }}</h2>
      <p>{{ t(
        'Avtoprav\'da haqiqiy imtihondagidek 20 ta savol va 25 daqiqa vaqt. Xatolaringiz saqlanadi, zaif mavzularingiz ko\'rsatiladi.',
        'Avtoprav\'да ҳақиқий имтиҳондагидек 20 та савол ва 25 дақиқа вақт. Хатоларингиз сақланади, заиф мавзуларингиз кўрсатилади.',
      ) }}</p>
      <NuxtLink to="/test/start/exam" class="btn-brand cta-btn" rel="nofollow">{{ t('Imtihon topshirish', 'Имтиҳон топшириш') }}</NuxtLink>
    </section>
  </SeoShell>
</template>

<style scoped>
.hero { margin-top: 1.25rem; }
.hero h1 { font-size: clamp(1.7rem, 1.2rem + 2vw, 2.6rem); font-weight: 800; letter-spacing: -0.035em; line-height: 1.12; text-wrap: balance; }
.hero p { margin-top: 0.75rem; max-width: 46rem; font-size: 1rem; line-height: 1.6; color: var(--text-3); }
.facts { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.25rem; }
.facts li { padding: 0.75rem 1.1rem; border-radius: 0.9rem; background: var(--surface); border: 1px solid var(--border-soft); }
.facts b { font-size: 1.5rem; font-weight: 800; color: var(--primary); }
.facts span { margin-left: 0.35rem; font-size: 0.875rem; color: var(--text-3); }

.block { margin-top: 2.5rem; scroll-margin-top: 4.5rem; }
.block h2 { font-size: 1.3rem; font-weight: 800; letter-spacing: -0.02em; }
.lead { margin-top: 0.35rem; font-size: 0.9375rem; color: var(--text-3); }

.tickets { display: grid; grid-template-columns: repeat(auto-fill, minmax(4.5rem, 1fr)); gap: 0.5rem; margin-top: 1rem; }
.tickets a { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 4rem; border-radius: 0.8rem; background: var(--surface); border: 1px solid var(--border-soft); }
.tickets a:hover { border-color: var(--primary); }
.tickets b { font-size: 1.15rem; font-weight: 800; line-height: 1; }
.tickets span { margin-top: 0.2rem; font-size: 0.6875rem; color: var(--text-4); }

.topics { display: grid; gap: 0.5rem; margin-top: 1rem; }
@media (min-width: 640px) { .topics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 960px) { .topics { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.topics a { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; height: 100%; padding: 0.85rem 1rem; border-radius: 0.85rem; font-size: 0.9375rem; font-weight: 600; background: var(--surface); border: 1px solid var(--border-soft); }
.topics a:hover { border-color: var(--primary); }
.topics small { flex-shrink: 0; font-size: 0.75rem; font-weight: 500; color: var(--text-4); }

.sample { margin-top: 1rem; overflow: hidden; border-radius: 1rem; background: var(--surface); border: 1px solid var(--border-soft); }
.sample li + li { border-top: 1px solid var(--divider); }
.sample a { display: block; padding: 0.8rem 1.1rem; font-size: 0.9375rem; line-height: 1.45; }
.sample a:hover { background: var(--surface-inset); }

.cta { padding: 1.5rem; border-radius: 1.1rem; background: var(--primary-soft); }
.cta p { margin-top: 0.4rem; max-width: 40rem; font-size: 0.9375rem; line-height: 1.6; color: var(--text-2); }
.cta-btn { height: 2.9rem; margin-top: 1rem; padding: 0 1.3rem; font-weight: 700; border-radius: 0.8rem; }
</style>
