<script setup lang="ts">
/**
 * Ochiq sahifadagi bitta savol: rasm, matn, variantlar (to'g'ri javob
 * belgilangan) va izoh. Savol sahifasida ham, bilet sahifasida ham shu.
 *
 * To'g'ri javob HTML'da doim bor (Google uni o'qiydi). Ko'rinishda esa
 * o'quvchi avval o'zi tanlashi mumkin: variantni bossa to'g'ri/xato
 * ko'rsatiladi. "Javobni ko'rsatish" ham bor.
 */
const props = withDefaults(defineProps<{
  question: {
    id: number
    slug: string
    text_uz: string
    text_kr: string
    image: string | null
    explanation_uz?: string | null
    explanation_kr?: string | null
    options: { text_uz: string, text_kr: string, is_correct: boolean }[]
  }
  /** Bilet ichida: "1-savol" yorlig'i va savol sahifasiga havola. */
  number?: number
  /** Savol sahifasida h1, ro'yxatda h2. */
  headingTag?: 'h1' | 'h2'
  /** Izoh ko'rsatilsinmi (bilet sahifasida qisqaroq bo'lishi uchun yo'q). */
  showExplanation?: boolean
  /** Rasm birinchi ekranda bo'lsa darhol yuklanadi. */
  eagerImage?: boolean
}>(), { headingTag: 'h2', showExplanation: true, eagerImage: false })

const { t, pick, to } = useSeoLang()

const text = computed(() => pick(props.question, 'text'))
const explanation = computed(() => props.showExplanation ? pick(props.question, 'explanation').trim() : '')
const correctIndex = computed(() => props.question.options.findIndex(o => o.is_correct))
const link = computed(() => to(`/savollar/${props.question.id}-${props.question.slug}`))

/** Tanlangan variant; null — hali tanlanmagan. JS'siz (bot) holatda javob ochiq turadi. */
const chosen = ref<number | null>(null)
const revealed = ref(false)
const mounted = ref(false)
onMounted(() => { mounted.value = true })

/** Brauzerda, hali tanlanmagan bo'lsa javob yashirin — o'quvchi o'zini sinasin. */
const hideAnswer = computed(() => mounted.value && chosen.value === null && !revealed.value)

function choose(i: number) {
  if (chosen.value !== null || revealed.value) return
  chosen.value = i
}

function state(i: number): 'correct' | 'wrong' | 'idle' {
  if (hideAnswer.value) return 'idle'
  if (i === correctIndex.value) return 'correct'
  if (i === chosen.value) return 'wrong'
  return 'idle'
}
</script>

<template>
  <article class="qcard" :aria-labelledby="`q-${question.id}`">
    <p v-if="number" class="qnum">
      <NuxtLink :to="link">{{ number }}-{{ t('savol', 'савол') }}</NuxtLink>
    </p>

    <figure v-if="question.image" class="qimg">
      <img :src="question.image" :alt="text" :loading="eagerImage ? 'eager' : 'lazy'"
           :fetchpriority="eagerImage ? 'high' : undefined" decoding="async" width="800" height="450">
    </figure>

    <component :is="headingTag" :id="`q-${question.id}`" class="qtext">
      <NuxtLink v-if="headingTag === 'h2'" :to="link">{{ text }}</NuxtLink>
      <template v-else>{{ text }}</template>
    </component>

    <ol class="opts">
      <li v-for="(o, i) in question.options" :key="i">
        <button type="button" class="opt" :class="`is-${state(i)}`" :disabled="!hideAnswer" @click="choose(i)">
          <span class="opt-key">{{ optionLabel(i) }}</span>
          <span class="opt-text">{{ pick(o, 'text') }}</span>
          <AppIcon v-if="state(i) === 'correct'" name="check-circle" :size="18" class="opt-mark" />
          <AppIcon v-else-if="state(i) === 'wrong'" name="x-circle" :size="18" class="opt-mark" />
        </button>
      </li>
    </ol>

    <div v-if="hideAnswer" class="actions">
      <span class="hint">{{ t('Javobni tanlang', 'Жавобни танланг') }}</span>
      <button type="button" class="reveal" @click="revealed = true">{{ t('Javobni ko\'rsatish', 'Жавобни кўрсатиш') }}</button>
    </div>

    <div v-show="!hideAnswer" class="answer">
      <p v-if="chosen !== null" class="verdict" :class="chosen === correctIndex ? 'ok' : 'bad'">
        {{ chosen === correctIndex ? t('To\'g\'ri!', 'Тўғри!') : t('Xato.', 'Хато.') }}
      </p>
      <p class="correct">
        <b>{{ t('To\'g\'ri javob', 'Тўғри жавоб') }}:</b>
        {{ optionLabel(correctIndex) }} — {{ pick(question.options[correctIndex], 'text') }}
      </p>
      <div v-if="explanation" class="expl">
        <h3>{{ t('Izoh', 'Изоҳ') }}</h3>
        <p>{{ explanation }}</p>
      </div>
    </div>
  </article>
</template>

<style scoped>
.qcard { padding: 1.25rem; border-radius: 1rem; background: var(--surface); border: 1px solid var(--border-soft); box-shadow: var(--shadow-soft); }
@media (min-width: 768px) { .qcard { padding: 1.5rem; } }
.qnum { margin-bottom: 0.6rem; font-size: 0.8125rem; font-weight: 700; color: var(--primary-ink); }
.qnum a:hover { text-decoration: underline; }
.qimg { margin: 0 0 1rem; overflow: hidden; border-radius: 0.75rem; background: var(--surface-inset); }
.qimg img { display: block; width: 100%; height: auto; max-height: 26rem; object-fit: contain; }
.qtext { font-size: 1.125rem; font-weight: 700; line-height: 1.45; letter-spacing: -0.01em; color: var(--text-1); }
h1.qtext { font-size: clamp(1.3rem, 1.1rem + 0.9vw, 1.7rem); line-height: 1.3; letter-spacing: -0.02em; }
.qtext a:hover { text-decoration: underline; }

.opts { display: grid; gap: 0.5rem; margin-top: 1rem; }
.opt { display: flex; align-items: flex-start; gap: 0.75rem; width: 100%; padding: 0.75rem 0.9rem; border-radius: 0.75rem; text-align: left; font-size: 0.9375rem; line-height: 1.45; color: var(--text-1); background: var(--surface-inset); border: 1.5px solid transparent; transition: border-color .15s, background .15s; }
.opt:not(:disabled) { cursor: pointer; }
.opt:not(:disabled):hover { border-color: var(--primary); }
.opt:disabled { cursor: default; }
.opt-key { flex-shrink: 0; min-width: 1.9rem; padding: 0.1rem 0.35rem; border-radius: 0.4rem; font-size: 0.75rem; font-weight: 700; text-align: center; color: var(--text-3); background: var(--surface); }
.opt-text { flex: 1; min-width: 0; }
.opt-mark { flex-shrink: 0; margin-top: 0.1rem; }
.opt.is-correct { background: var(--ok-surface); border-color: var(--ok); }
.opt.is-correct .opt-key, .opt.is-correct .opt-mark { color: var(--ok-ink); }
.opt.is-wrong { background: var(--danger-soft); border-color: var(--danger); }
.opt.is-wrong .opt-key, .opt.is-wrong .opt-mark { color: var(--danger-ink); }

.actions { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-top: 0.9rem; }
.hint { font-size: 0.8125rem; color: var(--text-3); }
.reveal { padding: 0.45rem 0.8rem; border-radius: 0.6rem; font-size: 0.8125rem; font-weight: 600; color: var(--primary-ink); background: var(--primary-soft); }

.answer { margin-top: 1rem; }
.verdict { font-weight: 700; }
.verdict.ok { color: var(--ok-ink); }
.verdict.bad { color: var(--danger-ink); }
.correct { font-size: 0.9375rem; line-height: 1.5; color: var(--text-2); }
.correct b { color: var(--ok-ink); }
.expl { margin-top: 0.9rem; padding: 0.9rem 1rem; border-radius: 0.75rem; background: var(--primary-soft); }
.expl h3 { font-size: 0.8125rem; font-weight: 700; color: var(--primary-ink); }
.expl p { margin-top: 0.35rem; font-size: 0.9375rem; line-height: 1.6; color: var(--text-1); white-space: pre-line; }
</style>
