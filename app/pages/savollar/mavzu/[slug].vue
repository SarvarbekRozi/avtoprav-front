<script setup lang="ts">
/**
 * Mavzu — /savollar/mavzu/{id}-{slug}: mavzudagi barcha savollar ro'yxati.
 * Ochiq, SSR.
 */
definePageMeta({ layout: false })

const route = useRoute()
const { t, pick, to } = useSeoLang()

const id = Number.parseInt(String(route.params.slug), 10)
if (!Number.isInteger(id) || id <= 0) {
  throw createError({ statusCode: 404, statusMessage: 'Mavzu topilmadi', fatal: true })
}

const { data, error } = await useFetch(`/api/seo/topic/${id}`, { key: `seo-topic-${id}` })
if (error.value || !data.value) {
  throw createError({ statusCode: error.value?.statusCode ?? 404, statusMessage: 'Mavzu topilmadi', fatal: true })
}

const page = computed(() => data.value!)
const topic = computed(() => page.value.topic)
const path = computed(() => `/savollar/mavzu/${topic.value.id}-${topic.value.slug}`)

if (String(route.params.slug) !== `${topic.value.id}-${topic.value.slug}`) {
  await navigateTo(to(path.value), { redirectCode: 301, replace: true })
}

const name = computed(() => pick(topic.value, 'name'))
const description = computed(() => pick(topic.value, 'description'))

useSeoPage({
  path: () => path.value,
  title: () => t(`${name.value} — YHQ savollari va javoblari | Avtoprav`, `${name.value} — ЙҲҚ саволлари ва жавоблари | Avtoprav`),
  description: () => seoClip(t(
    `"${name.value}" mavzusidagi ${topic.value.count} ta imtihon savoli: rasmlar, to'g'ri javoblar va izohlar. ${description.value}`,
    `"${name.value}" мавзусидаги ${topic.value.count} та имтиҳон саволи: расмлар, тўғри жавоблар ва изоҳлар. ${description.value}`,
  )),
  jsonLd: () => [{
    '@type': 'ItemList',
    'name': name.value,
    'numberOfItems': page.value.questions.length,
    'itemListElement': page.value.questions.map((q, i) => ({
      '@type': 'ListItem',
      'position': i + 1,
      'url': `${SEO_SITE}${to(`/savollar/${q.id}-${q.slug}`)}`,
      'name': pick(q, 'text'),
    })),
  }],
})
</script>

<template>
  <SeoShell :crumbs="[
    { label: t('Savollar', 'Саволлар'), to: '/savollar' },
    { label: name },
  ]">
    <header class="head">
      <h1>{{ t(`${name}: savollar va javoblar`, `${name}: саволлар ва жавоблар`) }}</h1>
      <p v-if="description">{{ description }}</p>
      <p>{{ t(
        `Mavzuda ${topic.count} ta savol. Savolni bosing — variantlar, to'g'ri javob va izohi ochiladi.`,
        `Мавзуда ${topic.count} та савол. Саволни босинг — вариантлар, тўғри жавоб ва изоҳи очилади.`,
      ) }}</p>
      <NuxtLink :to="`/test/start/topic?topic_id=${topic.id}`" class="btn-brand head-btn" rel="nofollow">
        <AppIcon name="target" :size="17" /> {{ t('Shu mavzu bo\'yicha test', 'Шу мавзу бўйича тест') }}
      </NuxtLink>
    </header>

    <ol class="qlist">
      <li v-for="(q, i) in page.questions" :key="q.id">
        <NuxtLink :to="to(`/savollar/${q.id}-${q.slug}`)">
          <span class="n">{{ i + 1 }}</span>
          <span class="txt">{{ pick(q, 'text') }}</span>
          <AppIcon v-if="q.has_image" name="eye" :size="15" class="img-mark" :aria-label="t('Rasmli', 'Расмли')" />
        </NuxtLink>
      </li>
    </ol>

    <section class="others">
      <h2>{{ t('Boshqa mavzular', 'Бошқа мавзулар') }}</h2>
      <ul>
        <li v-for="o in page.topics" :key="o.id">
          <NuxtLink :to="to(`/savollar/mavzu/${o.id}-${o.slug}`)" :aria-current="o.id === topic.id ? 'page' : undefined">
            {{ pick(o, 'name') }} <small>{{ o.count }}</small>
          </NuxtLink>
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
.qlist { margin-top: 1.5rem; overflow: hidden; border-radius: 1rem; background: var(--surface); border: 1px solid var(--border-soft); }
.qlist li + li { border-top: 1px solid var(--divider); }
.qlist a { display: flex; align-items: flex-start; gap: 0.85rem; padding: 0.85rem 1.1rem; font-size: 0.9375rem; line-height: 1.45; }
.qlist a:hover { background: var(--surface-inset); }
.n { flex-shrink: 0; min-width: 2rem; font-size: 0.8125rem; font-weight: 700; color: var(--text-4); font-variant-numeric: tabular-nums; }
.txt { flex: 1; min-width: 0; }
.img-mark { flex-shrink: 0; margin-top: 0.15rem; color: var(--text-4); }
.others { margin-top: 2.25rem; }
.others h2 { font-size: 1.15rem; font-weight: 800; }
.others ul { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }
.others a { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.45rem 0.8rem; border-radius: 999px; font-size: 0.875rem; font-weight: 600; background: var(--surface); border: 1px solid var(--border-soft); }
.others a:hover { border-color: var(--primary); }
.others a[aria-current="page"] { color: var(--primary-ink); background: var(--primary-soft); border-color: transparent; }
.others small { font-size: 0.75rem; color: var(--text-4); }
</style>
