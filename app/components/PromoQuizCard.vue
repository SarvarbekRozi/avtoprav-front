<script setup lang="ts">
/**
 * Premium sahifasidagi ikki kichik blok:
 *  1) PROMO KOD — masalan Telegram guruhidagi kunlik testning haftalik
 *     g'olibiga bot bergan kod (`POST /me/promo`);
 *  2) KUNLIK TEST — "g'olib bo'ling, Premium oling" va guruhga kirish tugmasi.
 *     Ma'lumot `GET /quiz/info` dan; guruh havolasi bo'lmasa blok ko'rinmaydi.
 */
const i18n = useI18n()
const auth = useAuthStore()

const isGuest = computed(() => auth.user?.is_guest ?? false)

const { data: quiz } = useAsyncData('quiz-info',
  () => apiFetch<{
    enabled: boolean
    start_at: string
    weekly_prize_days: number
    invite_url: string | null
  }>('/quiz/info'),
  { default: () => null, server: false, lazy: true })

const showQuiz = computed(() => !!quiz.value?.enabled && !!quiz.value?.invite_url)

/** "2 haftalik" / "10 kunlik" — backenddagi `QuizWeeklyPrize::prizeLabel()` bilan bir xil. */
const prizeLabel = computed(() => {
  const days = quiz.value?.weekly_prize_days ?? 0
  if (days <= 0) return null
  return days % 7 === 0
    ? i18n.t({ uz: `${days / 7} haftalik`, kr: `${days / 7} ҳафталик` })
    : i18n.t({ uz: `${days} kunlik`, kr: `${days} кунлик` })
})

const code = ref('')
const loading = ref(false)
const error = ref<string | null>(null)
const success = ref<string | null>(null)

async function redeem() {
  if (loading.value || !code.value.trim()) return
  loading.value = true
  error.value = null
  success.value = null
  try {
    const res = await apiFetch<{ days: number }>('/me/promo', {
      method: 'POST',
      body: { code: code.value.trim() },
    })
    success.value = i18n.t({
      uz: `Premium +${res.days} kun faollashtirildi! 🎉`,
      kr: `Премиум +${res.days} кун фаоллаштирилди! 🎉`,
    })
    code.value = ''
    await auth.fetchMe()
  }
  catch (e: any) {
    error.value = e?.status === 429 || e?.response?.status === 429
      ? i18n.t({ uz: 'Juda ko\'p urinish. Birozdan keyin qayta urining.', kr: 'Жуда кўп уриниш. Бироздан кейин қайта урининг.' })
      : e?.data?.message || i18n.t({ uz: 'Xatolik yuz berdi, qayta urining.', kr: 'Хатолик юз берди, қайта урининг.' })
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="pq" :class="showQuiz && 'pq-two'">
    <!-- Promo kod -->
    <section class="pq-card">
      <div class="pq-head">
        <span class="pq-icon pq-icon-amber"><AppIcon name="ticket" :size="18" /></span>
        <div class="min-w-0">
          <h2 class="pq-title">{{ i18n.t({ uz: 'Promo kod', kr: 'Промо код' }) }}</h2>
          <p class="pq-desc">
            {{ i18n.t({
              uz: 'Sovg\'a yoki g\'oliblik uchun olgan kodingizni kiriting.',
              kr: 'Совға ёки ғолиблик учун олган кодингизни киритинг.'
            }) }}
          </p>
        </div>
      </div>

      <p v-if="isGuest" class="pq-note">
        {{ i18n.t({
          uz: 'Promo kodni faollashtirish uchun avval ro\'yxatdan o\'ting.',
          kr: 'Промо кодни фаоллаштириш учун аввал рўйхатдан ўтинг.'
        }) }}
      </p>

      <form v-else class="pq-form" @submit.prevent="redeem">
        <label for="promo-code" class="sr-only">{{ i18n.t({ uz: 'Promo kod', kr: 'Промо код' }) }}</label>
        <input
          id="promo-code"
          v-model="code"
          type="text"
          class="pq-input"
          placeholder="AVTO-XXXX-XXXX"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          maxlength="32"
          :disabled="loading"
        >
        <button type="submit" class="pq-btn" :disabled="loading || !code.trim()">
          {{ loading
            ? i18n.t({ uz: 'Tekshirilmoqda…', kr: 'Текширилмоқда…' })
            : i18n.t({ uz: 'Faollashtirish', kr: 'Фаоллаштириш' }) }}
        </button>
      </form>

      <p v-if="success" class="pq-msg pq-msg-ok" role="status">
        <AppIcon name="check" :size="15" class="shrink-0" /> {{ success }}
      </p>
      <p v-else-if="error" class="pq-msg pq-msg-err" role="alert">
        <AppIcon name="alert" :size="15" class="shrink-0" /> {{ error }}
      </p>
    </section>

    <!-- Kunlik test — Telegram guruhi -->
    <section v-if="showQuiz" class="pq-card">
      <div class="pq-head">
        <span class="pq-icon pq-icon-blue"><AppIcon name="trophy" :size="18" /></span>
        <div class="min-w-0">
          <h2 class="pq-title">
            {{ prizeLabel
              ? i18n.t({ uz: `Bepul ${prizeLabel} Premium yutib oling`, kr: `Бепул ${prizeLabel} Премиум ютиб олинг` })
              : i18n.t({ uz: 'Telegram guruhda kunlik test', kr: 'Телеграм гуруҳда кунлик тест' }) }}
          </h2>
          <p class="pq-desc">
            {{ i18n.t({
              uz: `Har kuni soat ${quiz?.start_at} da Telegram guruhda test. Hafta davomida eng ko'p to'g'ri javob bergan g'olib bo'ladi.`,
              kr: `Ҳар куни соат ${quiz?.start_at} да Телеграм гуруҳда тест. Ҳафта давомида энг кўп тўғри жавоб берган ғолиб бўлади.`
            }) }}
          </p>
        </div>
      </div>

      <a :href="quiz!.invite_url!" target="_blank" rel="noopener" class="pq-join">
        <AppIcon name="send" :size="16" />
        {{ i18n.t({ uz: 'Guruhga qo\'shilish', kr: 'Гуруҳга қўшилиш' }) }}
      </a>
    </section>
  </div>
</template>

<style scoped>
.pq { display: grid; gap: 1rem; }
@media (min-width: 1024px) { .pq-two { grid-template-columns: 1fr 1fr; } }

.pq-card {
  display: flex; flex-direction: column; gap: 1rem;
  padding: 1.25rem 1.35rem;
  background: var(--surface);
  border: 1px solid var(--border-soft);
  border-radius: 1.25rem;
  box-shadow: var(--shadow-card);
}

.pq-head { display: flex; gap: 0.85rem; align-items: flex-start; }
.pq-icon {
  flex-shrink: 0;
  width: 2.5rem; height: 2.5rem; border-radius: 0.75rem;
  display: grid; place-items: center;
}
.pq-icon-amber { background: var(--warn-soft); color: var(--warn-ink); }
.pq-icon-blue  { background: var(--primary-soft); color: var(--primary-ink); }

.pq-title { font-size: 1rem; font-weight: 700; letter-spacing: -0.01em; color: var(--text-1); }
.pq-desc  { margin-top: 0.2rem; font-size: 0.8125rem; line-height: 1.5; color: var(--text-3); }
.pq-note  { font-size: 0.8125rem; color: var(--text-3); }

.pq-form { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.pq-input {
  flex: 1 1 12rem; min-width: 0;
  height: 2.75rem; padding: 0 0.9rem;
  border-radius: 0.75rem;
  border: 1px solid var(--border-soft);
  background: var(--surface-inset);
  color: var(--text-1);
  font-size: 0.9375rem; font-weight: 600; letter-spacing: 0.06em;
  text-transform: uppercase;
}
.pq-input::placeholder { color: var(--text-3); font-weight: 500; }
.pq-input:focus { outline: 2px solid var(--primary-ink); outline-offset: 1px; }

.pq-btn, .pq-join {
  height: 2.75rem; padding: 0 1.15rem;
  display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem;
  border-radius: 0.75rem;
  font-size: 0.875rem; font-weight: 600;
  color: #fff;
  background: var(--primary);
  transition: filter .15s;
}
.pq-btn:hover:not(:disabled), .pq-join:hover { filter: brightness(1.05); }
.pq-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.pq-join { align-self: flex-start; background: #229ed9; }

.pq-msg { display: flex; gap: 0.4rem; align-items: center; font-size: 0.8125rem; font-weight: 500; }
.pq-msg-ok  { color: var(--ok-ink); }
.pq-msg-err { color: var(--danger-ink); }
</style>
