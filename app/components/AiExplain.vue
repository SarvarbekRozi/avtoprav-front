<script setup lang="ts">
/**
 * Bitta savolning "AI tushuntirish" bloki — bellashuv natijasida ishlatiladi.
 *
 * Test natijasi sahifasidagi bilan bir xil xulq: izoh natija bilan BIRGA
 * keladi (faqat Premium'ga — backend bepul hisobga umuman yubormaydi),
 * tugma bosilganda qisqa "o'ylanmoqda" va matn yozilib chiqadi. Hech qanday
 * qo'shimcha so'rov yo'q.
 */
const props = defineProps<{
  /** Lotincha izoh (Premium bo'lmasa null). */
  uz?: string | null
  /** Kirillcha izoh (Premium bo'lmasa null). */
  kr?: string | null
  /** Bepul hisob — tugma o'rniga Premium'ga olib boradigan qulf. */
  locked: boolean
}>()

const i18n = useI18n()

/** Joriy tildagi izoh; yo'q bo'lsa ikkinchi tildagisi (bo'sh panel chiqmasin). */
const text = computed(() => {
  const kr = i18n.locale.value === 'uz_cyrl'
  return ((kr ? (props.kr || props.uz) : (props.uz || props.kr)) || '').trim()
})

const opened = ref(false)
const thinking = ref(false)
const typing = ref(false)
const shown = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

function reveal() {
  if (opened.value || !text.value) return
  opened.value = true
  const full = text.value

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    shown.value = full
    return
  }

  thinking.value = true
  timer = setTimeout(() => {
    thinking.value = false
    typing.value = true
    let i = 0
    const step = () => {
      i = Math.min(full.length, i + 3)
      shown.value = full.slice(0, i)
      if (i < full.length) timer = setTimeout(step, 24)
      else typing.value = false
    }
    step()
  }, 550)
}

onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <div class="ai-box">
    <NuxtLink v-if="locked" to="/pricing" class="ai-btn ai-btn-lock">
      <AppIcon name="lock" :size="14" />
      {{ i18n.t({ uz: 'AI tushuntirish — Premium', kr: 'AI тушунтириш — Премиум' }) }}
    </NuxtLink>

    <p v-else-if="!text" class="ai-none">
      {{ i18n.t({ uz: 'Bu savol uchun izoh hozircha tayyor emas.', kr: 'Бу савол учун изоҳ ҳозирча тайёр эмас.' }) }}
    </p>

    <button v-else-if="!opened" type="button" class="ai-btn" @click="reveal">
      <AppIcon name="ai" :size="15" />
      {{ i18n.t({ uz: 'AI tushuntirish', kr: 'AI тушунтириш' }) }}
    </button>

    <div v-else class="ai-panel">
      <div class="ai-head">
        <AppIcon name="ai" :size="15" />
        {{ i18n.t({ uz: 'AI tushuntirish', kr: 'AI тушунтириш' }) }}
      </div>
      <div v-if="thinking" class="ai-thinking" role="status">
        <span class="ai-dots"><i /><i /><i /></span>
        {{ i18n.t({ uz: 'AI o‘ylanmoqda…', kr: 'AI ўйланмоқда…' }) }}
      </div>
      <p v-else class="ai-text">{{ typing ? shown : text }}<span v-if="typing" class="ai-caret" /></p>
    </div>
  </div>
</template>

<style scoped>
.ai-box {
  --ai-bg:     #eef2ff;
  --ai-border: rgba(99, 102, 241, 0.20);
  --ai-ink:    #3730a3;
  --ai-accent: #4f46e5;
}
.dark .ai-box {
  --ai-bg:     rgba(99, 102, 241, 0.12);
  --ai-border: rgba(129, 140, 248, 0.30);
  --ai-ink:    #c7d2fe;
  --ai-accent: #a5b4fc;
}

.ai-btn {
  display: inline-flex; align-items: center; gap: 0.45rem;
  padding: 0.5rem 0.8rem;
  border-radius: 0.375rem; border: 1px solid var(--ai-border); background: var(--ai-bg);
  font-size: 0.8125rem; font-weight: 600; color: var(--ai-accent);
  transition: border-color 0.15s;
}
.ai-btn:hover { border-color: var(--ai-accent); }
.ai-btn-lock {
  background: var(--warn-soft);
  border-color: color-mix(in srgb, var(--warn) 45%, transparent);
  color: var(--warn-ink);
}
.dark .ai-btn-lock { color: var(--warn); }

.ai-none { font-size: 0.8125rem; color: var(--text-4); }

.ai-panel {
  padding: 0.75rem 0.9rem;
  border-radius: 0.6rem; border: 1px solid var(--ai-border); background: var(--ai-bg);
}
.ai-head { display: flex; align-items: center; gap: 0.4rem; font-size: 0.8125rem; font-weight: 600; color: var(--ai-accent); margin-bottom: 0.4rem; }
.ai-text { font-size: 0.875rem; line-height: 1.7; color: var(--ai-ink); white-space: pre-line; }

.ai-thinking { display: flex; align-items: center; gap: 0.5rem; font-size: 0.8125rem; color: var(--ai-accent); }
.ai-dots { display: inline-flex; gap: 3px; }
.ai-dots i {
  width: 5px; height: 5px; border-radius: 9999px; background: var(--ai-accent);
  animation: aiDot 1s infinite ease-in-out;
}
.ai-dots i:nth-child(2) { animation-delay: .15s; }
.ai-dots i:nth-child(3) { animation-delay: .3s; }
@keyframes aiDot { 0%, 80%, 100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-2px); } }

.ai-caret {
  display: inline-block; width: 2px; height: 0.9em; margin-left: 2px;
  background: var(--ai-accent); vertical-align: middle;
  animation: aiBlink 1s steps(2) infinite;
}
@keyframes aiBlink { 50% { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .ai-dots i, .ai-caret { animation: none; }
}
</style>
