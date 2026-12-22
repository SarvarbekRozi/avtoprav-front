<script setup lang="ts">
/**
 * Imtihon bileti — /savollar/bilet/{n}: biletdagi 20 ta savol javoblari bilan.
 * Ochiq, SSR. "5-bilet javoblari" kabi qidiruvlar uchun.
 */
definePageMeta({ layout: false })

const route = useRoute()
const { t, pick, to } = useSeoLang()

const number = Number(route.params.number)
if (!Number.isInteger(number) || number <= 0) {
  throw createError({ statusCode: 404, statusMessage: 'Bilet topilmadi', fatal: true })
}

const { data, error } = await useFetch(`/api/seo/ticket/${number}`, { key: `seo-ticket-${number}` })
if (error.value || !data.value) {
  throw createError({ statusCode: error.value?.statusCode ?? 404, statusMessage: 'Bilet topilmadi', fatal: true })
}

const ticket = computed(() => data.value!)
const title = computed(() => t(`${number}-bilet: savollar va javoblar`, `${number}-билет: саволлар ва жавоблар`))

useSeoPage({
  path: () => `/savollar/bilet/${number}`,
  title: () => t(`${number}-bilet javoblari — prava imtihon savollari | Avtoprav`, `${number}-билет жавоблари — права имтиҳон саволлари | Avtoprav`),
  description: () => seoClip(t(
    `Prava imtihonining ${number}-bileti: ${ticket.value.questions.length} ta savol, rasmlar, to'g'ri javoblar va izohlar. Birinchi savol: ${pick(ticket.value.questions[0], 'text')}`,
    `Права имтиҳонининг ${number}-билети: ${ticket.value.questions.length} та савол, расмлар, тўғри жавоблар ва изоҳлар. Биринчи савол: ${pick(ticket.value.questions[0], 'text')}`,
  )),
  image: () => ticket.value.questions.find(q => q.image)?.image,
  jsonLd: () => [{
    '@type': 'Quiz',
    'name': title.value,
    'inLanguage': t('uz', 'uz-Cyrl'),
    'educationalLevel': t('Haydovchilik guvohnomasi nazariy imtihoni', 'Ҳайдовчилик гувоҳномаси назарий имтиҳони'),
    'hasPart': ticket.value.questions.map((q) => {
      const correctIndex = q.options.findIndex(o => o.is_correct)
      return {
        '@type': 'Question',
        'eduQuestionType': 'Multiple choice',
        'name': pick(q, 'text'),
        'text': pick(q, 'text'),
        'url': `${SEO_SITE}${to(`/savollar/${q.id}-${q.slug}`)}`,
        'acceptedAnswer': { '@type': 'Answer', 'position': correctIndex, 'text': pick(q.options[correctIndex], 'text') },
        'suggestedAnswer': q.options
          .map((o, i) => ({ o, i }))
          .filter(({ o }) => !o.is_correct)
          .map(({ o, i }) => ({ '@type': 'Answer', 'position': i, 'text': pick(o, 'text') })),
      }
    }),
  }],
})
</script>

<template>
  <SeoShell :crumbs="[
    { label: t('Savollar', 'Саволлар'), to: '/savollar' },
    { label: t(`${number}-bilet`, `${number}-билет`) },
  ]">
    <header class="head">
      <h1>{{ title }}</h1>
      <p>{{ t(
        `Haydovchilik guvohnomasi imtihonining ${number}-biletidagi ${ticket.questions.length} ta savol. Variantni bosib o'zingizni sinang yoki javobni darhol ko'ring.`,
        `Ҳайдовчилик гувоҳномаси имтиҳонининг ${number}-билетидаги ${ticket.questions.length} та савол. Вариантни босиб ўзингизни синанг ёки жавобни дарҳол кўринг.`,
      ) }}</p>
      <NuxtLink :to="`/test/start/ticket?ticket_id=${ticket.id}`" class="btn-brand head-btn" rel="nofollow">
        <AppIcon name="clock" :size="17" /> {{ t('Shu biletni vaqt bilan yechish', 'Шу билетни вақт билан ечиш') }}
      </NuxtLink>
    </header>

    <div class="list">
      <SeoQuestionCard v-for="(q, i) in ticket.questions" :key="q.id" :question="q" :number="i + 1"
                       :show-explanation="false" :eager-image="i === 0" />
    </div>

    <nav class="pager" :aria-label="t('Biletlar', 'Билетлар')">
      <NuxtLink v-if="ticket.prev" :to="to(`/savollar/bilet/${ticket.prev}`)" class="pager-btn" rel="prev">
        <AppIcon name="chev-l" :size="16" /> {{ t(`${ticket.prev}-bilet`, `${ticket.prev}-билет`) }}
      </NuxtLink>
      <span v-else />
      <NuxtLink v-if="ticket.next" :to="to(`/savollar/bilet/${ticket.next}`)" class="pager-btn" rel="next">
        {{ t(`${ticket.next}-bilet`, `${ticket.next}-билет`) }} <AppIcon name="chev-r" :size="16" />
      </NuxtLink>
    </nav>

    <section class="all">
      <h2>{{ t('Barcha biletlar', 'Барча билетлар') }}</h2>
      <ul class="grid">
        <li v-for="n in ticket.tickets" :key="n">
          <NuxtLink :to="to(`/savollar/bilet/${n}`)" :aria-current="n === number ? 'page' : undefined">{{ n }}</NuxtLink>
        </li>
      </ul>
    </section>
  </SeoShell>
</template>

<style scoped>
.head { margin-top: 1rem; }
.head h1 { font-size: clamp(1.5rem, 1.2rem + 1.2vw, 2.1rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.2; }
.head p { margin-top: 0.5rem; max-width: 44rem; font-size: 0.9375rem; line-height: 1.6; color: var(--text-3); }
.head-btn { display: inline-flex; gap: 0.45rem; height: 2.75rem; margin-top: 1rem; padding: 0 1.1rem; font-weight: 700; border-radius: 0.75rem; }
.list { display: grid; gap: 1rem; margin-top: 1.5rem; max-width: 48rem; }
.pager { display: flex; justify-content: space-between; gap: 1rem; max-width: 48rem; margin-top: 1.25rem; }
.pager-btn { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.6rem 1rem; border-radius: 0.75rem; font-weight: 700; font-size: 0.9rem; background: var(--surface); border: 1px solid var(--border-soft); }
.pager-btn:hover { border-color: var(--primary); }
.all { margin-top: 2.25rem; }
.all h2 { font-size: 1.15rem; font-weight: 800; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(3rem, 1fr)); gap: 0.4rem; margin-top: 0.75rem; }
.grid a { display: grid; place-items: center; height: 2.75rem; border-radius: 0.65rem; font-weight: 700; font-size: 0.9rem; background: var(--surface); border: 1px solid var(--border-soft); }
.grid a:hover { border-color: var(--primary); }
.grid a[aria-current="page"] { color: var(--primary-contrast); background: var(--primary-strong); border-color: var(--primary-strong); }
</style>
