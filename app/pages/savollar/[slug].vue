<script setup lang="ts">
/**
 * Bitta imtihon savoli — /savollar/{id}-{slug} (va /kr/...).
 * Ochiq, SSR: Google har bir savolni alohida sahifa sifatida indekslaydi.
 */
definePageMeta({ layout: false })

const route = useRoute()
const { t, pick, to } = useSeoLang()

const id = Number.parseInt(String(route.params.slug), 10)
if (!Number.isInteger(id) || id <= 0) {
  throw createError({ statusCode: 404, statusMessage: 'Savol topilmadi', fatal: true })
}

const { data, error } = await useFetch(`/api/seo/question/${id}`, { key: `seo-question-${id}` })
if (error.value || !data.value) {
  throw createError({ statusCode: error.value?.statusCode ?? 404, statusMessage: 'Savol topilmadi', fatal: true })
}

const page = computed(() => data.value!)
const q = computed(() => page.value.question)
const path = computed(() => `/savollar/${q.value.id}-${q.value.slug}`)

// Eski yoki xato slug bilan kelsa — bitta to'g'ri manzilga 301.
if (String(route.params.slug) !== `${q.value.id}-${q.value.slug}`) {
  await navigateTo(to(path.value), { redirectCode: 301, replace: true })
}

const text = computed(() => pick(q.value, 'text'))
/** Mavzusi biriktirilmagan savol ham bo'ladi — u holda mavzu havolalari chiqmaydi. */
const topic = computed(() => page.value.topic)
const topicName = computed(() => pick(topic.value, 'name'))
const topicPath = computed(() => topic.value ? `/savollar/mavzu/${topic.value.id}-${topic.value.slug}` : '')
const correct = computed(() => q.value.options.find(o => o.is_correct)!)
const firstTicket = computed(() => q.value.tickets[0] ?? null)

/** "Bu savol haqida" — gaplar bitta satrda yig'iladi (shablondagi v-if'lar orasida bo'shliq yo'qolardi). */
const aboutText = computed(() => {
  const tk = firstTicket.value
  return [
    topic.value
      ? t(`Ushbu savol haydovchilik guvohnomasi (prava) nazariy imtihonidagi "${topicName.value}" mavzusiga tegishli.`,
          `Ушбу савол ҳайдовчилик гувоҳномаси (права) назарий имтиҳонидаги "${topicName.value}" мавзусига тегишли.`)
      : t('Ushbu savol haydovchilik guvohnomasi (prava) nazariy imtihonining rasmiy savollaridan biri.',
          'Ушбу савол ҳайдовчилик гувоҳномаси (права) назарий имтиҳонининг расмий саволларидан бири.'),
    tk
      ? t(`Imtihon biletlarida u ${tk.number}-bilet, ${tk.position}-savol sifatida uchraydi.`,
          `Имтиҳон билетларида у ${tk.number}-билет, ${tk.position}-савол сифатида учрайди.`)
      : '',
    topic.value
      ? t(`Mavzuda jami ${topic.value.count} ta savol bor, bu ularning ${page.value.position}-si.`,
          `Мавзуда жами ${topic.value.count} та савол бор, бу уларнинг ${page.value.position}-си.`)
      : '',
  ].filter(Boolean).join(' ')
})

useSeoPage({
  path: () => path.value,
  title: () => `${seoClip(text.value, 62)} — ${t('javobi', 'жавоби')} | Avtoprav`,
  description: () => seoClip(
    `${text.value} ${t('To\'g\'ri javob', 'Тўғри жавоб')}: ${pick(correct.value, 'text')}. `
    + t('YHQ imtihon savoli.', 'ЙҲҚ имтиҳон саволи.'),
  ),
  image: () => q.value.image,
  jsonLd: () => [{
    // Google "Education Q&A" — savol, to'g'ri va noto'g'ri javoblar.
    '@type': 'Quiz',
    'name': text.value,
    'inLanguage': t('uz', 'uz-Cyrl'),
    'educationalLevel': t('Haydovchilik guvohnomasi nazariy imtihoni', 'Ҳайдовчилик гувоҳномаси назарий имтиҳони'),
    ...(topicName.value ? { about: { '@type': 'Thing', 'name': topicName.value } } : {}),
    'hasPart': [{
      '@type': 'Question',
      'eduQuestionType': 'Multiple choice',
      'learningResourceType': 'Practice problem',
      'name': text.value,
      'text': text.value,
      ...(q.value.image ? { image: q.value.image } : {}),
      'encodingFormat': 'text/html',
      'acceptedAnswer': {
        '@type': 'Answer',
        'position': q.value.options.indexOf(correct.value),
        'text': pick(correct.value, 'text'),
        'encodingFormat': 'text/html',
        ...(pick(q.value, 'explanation') ? { answerExplanation: { '@type': 'Comment', 'text': pick(q.value, 'explanation'), 'encodingFormat': 'text/html' } } : {}),
      },
      'suggestedAnswer': q.value.options
        .map((o, i) => ({ o, i }))
        .filter(({ o }) => !o.is_correct)
        .map(({ o, i }) => ({ '@type': 'Answer', 'position': i, 'text': pick(o, 'text'), 'encodingFormat': 'text/html' })),
    }],
  }],
})
</script>

<template>
  <SeoShell :crumbs="[
    { label: t('Savollar', 'Саволлар'), to: '/savollar' },
    ...(topic ? [{ label: topicName, to: topicPath }] : []),
    { label: text },
  ]">
    <div class="layout">
      <div class="col">
        <div class="meta">
          <NuxtLink v-if="topic" :to="to(topicPath)" class="pill">{{ topicName }}</NuxtLink>
          <NuxtLink v-for="tk in q.tickets" :key="tk.number" :to="to(`/savollar/bilet/${tk.number}`)" class="pill pill-soft">
            {{ tk.number }}-{{ t('bilet', 'билет') }}, {{ tk.position }}-{{ t('savol', 'савол') }}
          </NuxtLink>
        </div>

        <SeoQuestionCard :question="q" heading-tag="h1" eager-image />

        <nav class="pager" :aria-label="t('Boshqa savollar', 'Бошқа саволлар')">
          <NuxtLink v-if="page.prev" :to="to(`/savollar/${page.prev.id}-${page.prev.slug}`)" class="pager-link" rel="prev">
            <small><AppIcon name="chev-l" :size="14" /> {{ t('Oldingi savol', 'Олдинги савол') }}</small>
            <span>{{ pick(page.prev, 'text') }}</span>
          </NuxtLink>
          <span v-else />
          <NuxtLink v-if="page.next" :to="to(`/savollar/${page.next.id}-${page.next.slug}`)" class="pager-link next" rel="next">
            <small>{{ t('Keyingi savol', 'Кейинги савол') }} <AppIcon name="chev-r" :size="14" /></small>
            <span>{{ pick(page.next, 'text') }}</span>
          </NuxtLink>
        </nav>

        <section class="about">
          <h2>{{ t('Bu savol haqida', 'Бу савол ҳақида') }}</h2>
          <p>{{ aboutText }}</p>
        </section>
      </div>

      <aside class="side">
        <div class="cta">
          <p class="cta-title">{{ t('Imtihonga tayyormisiz?', 'Имтиҳонга тайёрмисиз?') }}</p>
          <p class="cta-text">{{ t(
            'Haqiqiy imtihondagidek 20 ta savol, 25 daqiqa. Xatolaringiz saqlanadi va qayta ishlanadi.',
            'Ҳақиқий имтиҳондагидек 20 та савол, 25 дақиқа. Хатоларингиз сақланади ва қайта ишланади.',
          ) }}</p>
          <NuxtLink to="/test/start/exam" class="btn-brand cta-btn" rel="nofollow">{{ t('Imtihon topshirish', 'Имтиҳон топшириш') }}</NuxtLink>
          <NuxtLink v-if="firstTicket" :to="to(`/savollar/bilet/${firstTicket.number}`)" class="cta-link">
            {{ t(`${firstTicket.number}-biletning barcha savollari`, `${firstTicket.number}-билетнинг барча саволлари`) }}
          </NuxtLink>
        </div>

        <section v-if="page.related.length" class="related">
          <h2>{{ topic ? t('Shu mavzudagi boshqa savollar', 'Шу мавзудаги бошқа саволлар') : t('Boshqa savollar', 'Бошқа саволлар') }}</h2>
          <ul>
            <li v-for="r in page.related" :key="r.id">
              <NuxtLink :to="to(`/savollar/${r.id}-${r.slug}`)">{{ pick(r, 'text') }}</NuxtLink>
            </li>
          </ul>
          <NuxtLink v-if="topic" :to="to(topicPath)" class="related-all">
            {{ t('Mavzudagi barcha savollar', 'Мавзудаги барча саволлар') }} ({{ topic.count }}) →
          </NuxtLink>
          <NuxtLink v-else :to="to('/savollar')" class="related-all">
            {{ t('Barcha savollar', 'Барча саволлар') }} →
          </NuxtLink>
        </section>
      </aside>
    </div>
  </SeoShell>
</template>

<style scoped>
.layout { display: grid; gap: 1.5rem; margin-top: 1.25rem; }
@media (min-width: 960px) { .layout { grid-template-columns: minmax(0, 1fr) 19rem; align-items: start; } }
.col { min-width: 0; }
.meta { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.9rem; }
.pill { padding: 0.3rem 0.7rem; border-radius: 999px; font-size: 0.8125rem; font-weight: 600; color: var(--primary-ink); background: var(--primary-soft); }
.pill-soft { color: var(--text-2); background: var(--surface-inset); }
.pill:hover { text-decoration: underline; }

.pager { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 1rem; }
.pager-link { display: block; min-width: 0; padding: 0.8rem 1rem; border-radius: 0.85rem; background: var(--surface); border: 1px solid var(--border-soft); }
.pager-link:hover { border-color: var(--primary); }
.pager-link.next { text-align: right; }
.pager-link small { display: inline-flex; align-items: center; gap: 0.2rem; font-size: 0.75rem; font-weight: 600; color: var(--text-3); }
.pager-link span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 0.2rem; font-size: 0.875rem; font-weight: 600; line-height: 1.4; }

.about { margin-top: 1.5rem; }
.about h2, .related h2 { font-size: 1rem; font-weight: 700; }
.about p { margin-top: 0.4rem; font-size: 0.9375rem; line-height: 1.6; color: var(--text-3); }

.side { display: grid; gap: 1rem; min-width: 0; }
@media (min-width: 960px) { .side { position: sticky; top: 5rem; } }
.cta { padding: 1.25rem; border-radius: 1rem; background: var(--surface); border: 1px solid var(--border-soft); }
.cta-title { font-size: 1.05rem; font-weight: 800; }
.cta-text { margin-top: 0.4rem; font-size: 0.875rem; line-height: 1.5; color: var(--text-3); }
.cta-btn { width: 100%; height: 2.75rem; margin-top: 0.9rem; font-weight: 700; border-radius: 0.75rem; }
.cta-link { display: block; margin-top: 0.75rem; font-size: 0.8125rem; font-weight: 600; text-align: center; color: var(--primary-ink); }
.cta-link:hover { text-decoration: underline; }
.related { padding: 1.25rem; border-radius: 1rem; background: var(--surface); border: 1px solid var(--border-soft); }
.related ul { display: grid; gap: 0.1rem; margin-top: 0.6rem; }
.related li a { display: block; padding: 0.45rem 0; font-size: 0.875rem; line-height: 1.4; color: var(--text-2); border-bottom: 1px solid var(--divider); }
.related li a:hover { color: var(--text-1); text-decoration: underline; }
.related-all { display: block; margin-top: 0.75rem; font-size: 0.8125rem; font-weight: 700; color: var(--primary-ink); }
</style>
