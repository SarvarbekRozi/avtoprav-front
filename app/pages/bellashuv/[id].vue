<script setup lang="ts">
import type { DuelPlayerView, DuelState } from '~/composables/useDuel'

// O'yin ekranida suzuvchi qo'ng'iroq va "taklif" tugmasi chalg'itmasin.
definePageMeta({ middleware: 'auth', layout: 'default', mobileChrome: false })

const route = useRoute()
const router = useRouter()
const i18n = useI18n()
const auth = useAuthStore()
const { formatMs, botLevelLabel, displayName, inviteUrl, shareInvite, errorText, onSession } = useDuel()

useHead({ title: () => i18n.t({ uz: 'Bellashuv', kr: 'Беллашув' }) })

/** Javobdan keyin to'g'ri/xato shuncha ko'rsatiladi — config/duel.php `feedback_ms` bilan bir xil. */
const FEEDBACK_MS = 1000

const duelId = computed(() => Number(route.params.id))
const state = ref<DuelState | null>(null)
const loadError = ref('')
const actionError = ref('')
const limitReached = ref(false)
const busy = ref(false)

/* ── Soat ──────────────────────────────────────────────────────────────────
   Vaqtni server o'lchaydi; ekrandagi taymer server soatiga moslanadi
   (offset = server − mahalliy, so'rovning yarim yo'li hisobga olinadi).
   Telefon soati noto'g'ri bo'lsa ham taymer to'g'ri ko'rsatadi. */
const offset = ref(0)
const now = ref(Date.now())
const serverNow = computed(() => now.value + offset.value)

let pollTimer: ReturnType<typeof setTimeout> | null = null
let tickTimer: ReturnType<typeof setInterval> | null = null
let feedbackTimer: ReturnType<typeof setTimeout> | null = null
let alive = true
/** Har qayta ishga tushirishda oshadi — eski so'rov zanjiri o'zini to'xtatadi (ikki parallel zanjir bo'lmaydi). */
let loopGen = 0

/* ── Javob holati ───────────────────────────────────────────────────────── */
const picked = ref<number | null>(null)
const sending = ref(false)
const feedback = ref<{ position: number, is_correct: boolean, correct_option_id: number | null, selected_option_id: number | null } | null>(null)
let pending: DuelState | null = null
let timedOutPosition = 0
/** Javob yuborilgan payt (server soati) — natija ko'rsatilganda taymer shu yerda to'xtaydi. */
const sentAtAnswer = ref(0)

function syncClock(serverMs: number, sentAt: number) {
  offset.value = serverMs - (sentAt + Date.now()) / 2
}

/**
 * Yangi holatni qabul qiladi. Javoblar soni faqat oshadi — undan kam bo'lgan
 * holat (javobdan OLDIN yuborilgan, lekin KEYIN kelgan so'rov) eskirgan va
 * tashlanadi, aks holda ekranga oldingi savol qaytib chiqardi. Javob natijasi
 * ko'rsatilayotganda eng yangisi `pending`da turadi — u ham hisobga olinadi.
 */
function accept(s: DuelState) {
  const cur = state.value
  const known = Math.max(
    cur && cur.id === s.id ? cur.me.answered : -1,
    pending && pending.id === s.id ? pending.me.answered : -1,
  )
  if (s.me.answered < known) return

  if (feedback.value) {
    // Javob natijasi ko'rsatilayotganda savolni almashtirmaymiz — faqat raqib yangilanadi.
    pending = s
    if (cur) cur.opponent = s.opponent
    return
  }

  state.value = s
  if (s.id !== duelId.value) {
    // Qidiruvda boshqa kutayotgan odamning bellashuviga qo'shildik.
    router.replace(`/bellashuv/${s.id}`)
  }
}

async function fetchState() {
  const sentAt = Date.now()
  // Varaq yashirin bo'lsa server bizni "lobbida" deb hisoblamasin — aks holda
  // do'st kelganda o'yin bildirmasdan boshlanib, savollar vaqti o'tib ketardi.
  const away = import.meta.client && document.hidden ? '?away=1' : ''
  try {
    const s = await apiFetch<DuelState>(`/duels/${state.value?.id ?? duelId.value}${away}`)
    syncClock(s.server_ms, sentAt)
    accept(s)
    loadError.value = ''
  }
  catch (e: any) {
    const status = e?.statusCode || e?.response?.status
    if (status === 403 || status === 404) {
      loadError.value = i18n.t({ uz: 'Bellashuv topilmadi.', kr: 'Беллашув топилмади.' })
      alive = false
    }
    // Tarmoq uzilishi: keyingi so'rovda qayta uriniladi.
  }
}

function pollDelay(): number | null {
  const s = state.value
  const p = s?.phase
  if (p === 'finished' || p === 'cancelled') return null
  // Savol "3-2-1" tugaganda beriladi — aynan o'sha paytda so'raymiz.
  if (p === 'countdown' && s?.turn) return Math.min(1500, Math.max(50, s.turn.served_ms - serverNow.value + 60))
  if (p === 'ready') return 4000
  if (p === 'waiting') return 2000
  // Do'st hali o'ynamagan — natija soatlab kutilishi mumkin, tez-tez so'rash shart emas.
  if (p === 'waiting_opponent' && s?.opponent && !s.opponent.started) return 10000
  return 1500
}

async function loop(gen: number) {
  if (!alive || gen !== loopGen) return
  await fetchState()
  if (!alive || gen !== loopGen) return
  const d = pollDelay()
  if (d !== null) pollTimer = setTimeout(() => loop(gen), d)
}

function restartLoop() {
  if (!alive) return
  if (pollTimer) clearTimeout(pollTimer)
  loopGen++
  void loop(loopGen)
}

function onVisibility() {
  if (!document.hidden) restartLoop()
}

onMounted(() => {
  // Birinchi kirishda mehmon hisobi hidratsiyadan keyin ochiladi — so'rovlar
  // undan oldin ketsa 401 olib, sessiyani o'chirib yuborardi.
  onSession(() => restartLoop())
  tickTimer = setInterval(() => {
    now.value = Date.now()
    autoTimeout()
  }, 100)
  document.addEventListener('visibilitychange', onVisibility)
})

onBeforeUnmount(() => {
  alive = false
  if (pollTimer) clearTimeout(pollTimer)
  if (tickTimer) clearInterval(tickTimer)
  if (feedbackTimer) clearTimeout(feedbackTimer)
  document.removeEventListener('visibilitychange', onVisibility)
})

/* ── Hosila qiymatlar ──────────────────────────────────────────────────── */

const phase = computed(() => state.value?.phase ?? null)

const countdown = computed(() => {
  const t = state.value?.turn
  return t ? Math.max(1, Math.ceil((t.served_ms - serverNow.value) / 1000)) : 0
})

const limitMs = computed(() => (state.value?.seconds_per_question ?? 20) * 1000)
const remainingMs = computed(() => {
  const t = state.value?.turn
  if (!t) return 0
  if (feedback.value) return Math.max(0, t.deadline_ms - (sentAtAnswer.value || serverNow.value))
  return Math.max(0, Math.min(limitMs.value, t.deadline_ms - serverNow.value))
})
const timeFrac = computed(() => remainingMs.value / limitMs.value)

const searchFrac = computed(() => {
  const s = state.value?.search
  if (!s) return 0
  return Math.min(1, Math.max(0, (serverNow.value - s.started_ms) / (s.robot_after_ms - s.started_ms)))
})

const myTrophies = computed(() => state.value?.result?.trophies ?? auth.user?.duel_trophies ?? 0)

const inGame = computed(() => phase.value === 'countdown' || phase.value === 'playing' || phase.value === 'waiting_opponent')

function initial(name: string) {
  return (name || '?').trim().charAt(0).toUpperCase()
}

function dots(p: DuelPlayerView | null | undefined) {
  const n = state.value?.question_count ?? 10
  return Array.from({ length: n }, (_, i) => p?.marks[i] ?? 'none')
}

function optionState(id: number): 'idle' | 'picked' | 'correct' | 'wrong' | 'dim' {
  const f = feedback.value
  if (f) {
    if (id === f.correct_option_id) return 'correct'
    if (id === f.selected_option_id && !f.is_correct) return 'wrong'
    return 'dim'
  }
  return picked.value === id ? 'picked' : 'idle'
}

/* ── Amallar ───────────────────────────────────────────────────────────── */

async function choose(optionId: number | null) {
  const s = state.value
  if (!s?.turn?.question || sending.value || feedback.value || phase.value !== 'playing') return
  // Oldingi javob natijasi ko'rsatilayotgan paytda keyingi savolning soati hali boshlanmagan
  if (serverNow.value < s.turn.served_ms - 400) return
  const position = s.turn.position
  sending.value = true
  picked.value = optionId
  sentAtAnswer.value = serverNow.value
  const sentAt = Date.now()
  try {
    const res = await apiFetch<{ answer: { position: number, is_correct: boolean, correct_option_id: number | null, selected_option_id: number | null }, state: DuelState }>(
      `/duels/${s.id}/answer`, { method: 'POST', body: { position, option_id: optionId } },
    )
    syncClock(res.state.server_ms, sentAt)
    actionError.value = ''
    feedback.value = res.answer
    pending = res.state
    feedbackTimer = setTimeout(() => {
      feedback.value = null
      picked.value = null
      if (pending) {
        const next = pending
        pending = null
        accept(next)
      }
    }, FEEDBACK_MS)
  }
  catch (e: any) {
    picked.value = null
    const code = e?.data?.code
    if (code === 'stale_position' || code === 'duel_not_running') await fetchState()
    else actionError.value = errorText(e, { uz: 'Javob yuborilmadi. Internetni tekshiring.', kr: 'Жавоб юборилмади. Интернетни текширинг.' })
  }
  finally {
    sending.value = false
  }
}

/** Vaqt tugadi — server baribir yopadi, lekin keyingi savolni kutib o'tirmaslik uchun o'zimiz yuboramiz. */
function autoTimeout() {
  const t = state.value?.turn
  if (!t?.question || phase.value !== 'playing' || sending.value || feedback.value) return
  if (serverNow.value > t.deadline_ms + 250 && timedOutPosition !== t.position) {
    timedOutPosition = t.position
    void choose(null)
  }
}

async function post(path: string, body?: any): Promise<DuelState | null> {
  busy.value = true
  actionError.value = ''
  const sentAt = Date.now()
  try {
    const s = await apiFetch<DuelState>(path, { method: 'POST', body })
    syncClock(s.server_ms, sentAt)
    accept(s)
    restartLoop()
    return s
  }
  catch (e: any) {
    actionError.value = errorText(e, { uz: 'Xatolik yuz berdi. Qayta urining.', kr: 'Хатолик юз берди. Қайта урининг.' })
    return null
  }
  finally {
    busy.value = false
  }
}

const playRobot = () => post(`/duels/${state.value!.id}/robot`)
const startRun = () => post(`/duels/${state.value!.id}/start`)

/**
 * Qidiruv yoki taklifni bekor qilish. Aynan shu soniyada raqib topilib
 * qolgan bo'lsa, server bekor qilmaydi — o'yin boshlangan ekranda qolamiz,
 * aks holda odam lobbiga ketib, o'zi bilmagan o'yinni yutqazardi.
 */
async function cancel() {
  const s = await post(`/duels/${state.value!.id}/leave`)
  if (!s || s.phase === 'cancelled') await navigateTo('/bellashuv')
}

async function onExit() {
  const p = phase.value
  if (p === 'searching') return cancel()
  // Do'st kutilayotganda chiqish taklifni BEKOR QILMAYDI — u 24 soat ochiq
  // turadi (bekor qilish uchun alohida tugma bor).
  if (p === 'countdown' || p === 'playing') {
    const ok = window.confirm(i18n.t({
      uz: 'Bellashuvdan chiqasizmi? Qolgan savollar javobsiz qoladi va raqib yutadi.',
      kr: 'Беллашувдан чиқасизми? Қолган саволлар жавобсиз қолади ва рақиб ютади.',
    }))
    if (!ok) return
    await post(`/duels/${state.value!.id}/leave`, { forfeit: true })
  }
  await navigateTo('/bellashuv')
}

// Ismsiz mehmon (oldingi o'yinini ismsiz boshlagan) yangisidan oldin ismini yozadi
const nameGate = reactive(useGuestNameGate())

function startNew(kind: 'search' | 'invite') {
  nameGate.guard(() => beginNew(kind))
}

async function beginNew(kind: 'search' | 'invite') {
  busy.value = true
  actionError.value = ''
  limitReached.value = false
  try {
    const s = await apiFetch<DuelState>(`/duels/${kind}`, { method: 'POST' })
    await navigateTo(`/bellashuv/${s.id}`)
  }
  catch (e: any) {
    if (e?.data?.code === 'duel_limit_reached') limitReached.value = true
    actionError.value = errorText(e, { uz: 'Bellashuv boshlanmadi.', kr: 'Беллашув бошланмади.' })
  }
  finally {
    busy.value = false
  }
}

/* ── Reaksiyalar ────────────────────────────────────────────────────────── */
// Kalitlar config/duel.php dagi `emotes` bilan bir xil (server shu ro'yxatni tekshiradi)
const emotes = [
  { key: 'clap', icon: 'thumbs-up', tone: 'blue' as const, label: i18n.t({ uz: 'Barakalla', kr: 'Баракалла' }) },
  { key: 'fire', icon: 'flame', tone: 'orange' as const, label: i18n.t({ uz: 'Zo\'r', kr: 'Зўр' }) },
  { key: 'laugh', icon: 'laugh', tone: 'gold' as const, label: i18n.t({ uz: 'Kulgili', kr: 'Кулгили' }) },
  { key: 'party', icon: 'party-popper', tone: 'violet' as const, label: i18n.t({ uz: 'Tabriklayman', kr: 'Табриклайман' }) },
]
function emoteIcon(key: string) {
  return emotes.find(e => e.key === key) ?? emotes[0]!
}
const myEmote = ref<string | null>(null)
/** Har yuborishda oshadi — bir xil reaksiya ketma-ket bosilsa ham animatsiya qayta o'ynaydi. */
const myEmoteKey = ref(0)
let emoteTimer: ReturnType<typeof setTimeout> | null = null
async function sendEmote(e: string) {
  myEmote.value = e
  myEmoteKey.value++
  if (emoteTimer) clearTimeout(emoteTimer)
  emoteTimer = setTimeout(() => { myEmote.value = null }, 2500)
  try { await apiFetch(`/duels/${state.value!.id}/emote`, { method: 'POST', body: { emote: e } }) }
  catch { /* reaksiya muhim emas */ }
}

/* ── Taklif havolasi ───────────────────────────────────────────────────── */
const copied = ref(false)
async function copyLink() {
  if (!state.value?.code) return
  try {
    await navigator.clipboard.writeText(inviteUrl(state.value.code))
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  }
  catch { /* eski brauzer — havola ekranda ko'rinib turibdi */ }
}

/* ── Natija ─────────────────────────────────────────────────────────────── */
const result = computed(() => state.value?.result ?? null)
const showReview = ref(false)

// XP va kubok yangilansin (yon panel, bosh sahifa)
watch(phase, (p) => {
  if (p === 'finished') void auth.fetchMe()
})

const resultTitle = computed(() => {
  const r = result.value?.result
  if (r === 'win') return i18n.t({ uz: 'G\'alaba!', kr: 'Ғалаба!' })
  if (r === 'draw') return i18n.t({ uz: 'Durang', kr: 'Дуранг' })
  return i18n.t({ uz: 'Bu safar raqib yutdi', kr: 'Бу сафар рақиб ютди' })
})
</script>

<template>
  <ClientOnly>
    <div class="duel min-h-screen" style="background: var(--canvas);">
      <div class="mx-auto w-full max-w-[760px] px-4 sm:px-6 pt-4 sm:pt-8 pb-16 flex flex-col gap-3 sm:gap-4">

        <!-- Yuqori qator -->
        <div class="flex items-center gap-2">
          <button type="button" class="duel-chip duel-chip-btn" @click="onExit">
            <AppIcon name="chev-l" :size="18" />
            <span class="hidden sm:inline">
              {{ inGame ? i18n.t({ uz: 'Chiqish', kr: 'Чиқиш' }) : i18n.t({ uz: 'Bellashuvlar', kr: 'Беллашувлар' }) }}
            </span>
          </button>
          <div class="flex-1 inline-flex items-center justify-center gap-2 text-base font-semibold" style="color: var(--text-1);">
            <AppIcon name="swords" :size="17" style="color: var(--primary);" />
            {{ i18n.t({ uz: 'Bellashuv', kr: 'Беллашув' }) }}
          </div>
          <div class="duel-chip tabular-nums" :title="i18n.t({ uz: 'Kubok', kr: 'Кубок' })">
            <img src="/images/duel/trophy.webp" alt="" class="w-5 h-auto">
            <span class="font-semibold" style="color: var(--text-1);">{{ myTrophies }}</span>
          </div>
        </div>

        <div v-if="actionError" class="duel-alert" role="alert">
          <AppIcon name="alert" :size="16" class="shrink-0" />
          <span class="flex-1">{{ actionError }}</span>
          <NuxtLink v-if="limitReached" to="/pricing" class="font-semibold underline">Premium</NuxtLink>
        </div>

        <div v-if="loadError" class="card p-8 text-center">
          <div class="font-medium mb-4" style="color: var(--danger-ink);">{{ loadError }}</div>
          <NuxtLink to="/bellashuv" class="btn-primary">{{ i18n.t({ uz: 'Bellashuvlarga', kr: 'Беллашувларга' }) }}</NuxtLink>
        </div>

        <div v-else-if="!state" class="card p-8 space-y-3">
          <div class="h-5 w-1/2 mx-auto rounded animate-pulse" style="background: var(--surface-inset);"></div>
          <div class="h-24 rounded-xl animate-pulse" style="background: var(--surface-inset);"></div>
        </div>

        <template v-else>
          <!-- ─────────── QIDIRUV ─────────── -->
          <section v-if="phase === 'searching'" class="stage anim-in">
            <span class="stage-glow" aria-hidden="true"></span>
            <div class="stage-vs">
              <div class="stage-player">
                <div class="radar" aria-hidden="true">
                  <span class="radar-ring"></span><span class="radar-ring r2"></span><span class="radar-ring r3"></span>
                  <span class="stage-avatar">
                    <img v-if="state.me.avatar" :src="state.me.avatar" alt="" class="w-full h-full object-cover rounded-full">
                    <span v-else>{{ initial(state.me.name) }}</span>
                  </span>
                </div>
                <div class="stage-name">{{ i18n.t({ uz: 'Siz', kr: 'Сиз' }) }}</div>
              </div>
              <div class="stage-vs-badge">VS</div>
              <div class="stage-player">
                <div class="stage-slot-wrap" aria-hidden="true"><div class="stage-slot"><AppIcon name="search" :size="28" /></div></div>
                <div class="stage-name opacity-80">{{ i18n.t({ uz: 'Qidirilmoqda', kr: 'Қидирилмоқда' }) }}</div>
              </div>
            </div>

            <h1 class="stage-title">{{ i18n.t({ uz: 'Raqib qidirilmoqda…', kr: 'Рақиб қидирилмоқда…' }) }}</h1>
            <p class="stage-sub">{{ i18n.t({ uz: 'Hozir onlayn o\'yinchilar orasidan topyapmiz', kr: 'Ҳозир онлайн ўйинчилар орасидан топяпмиз' }) }}</p>

            <div class="stage-track"><div class="stage-fill" :style="{ width: `${searchFrac * 100}%` }"></div></div>
            <p class="stage-hint tabular-nums">
              <AppIcon name="timer" :size="15" class="shrink-0" />
              {{ i18n.t({ uz: `Raqib ${state.search ? Math.round((state.search.robot_after_ms - state.search.started_ms) / 1000) : 20} soniya ichida topiladi`, kr: `Рақиб ${state.search ? Math.round((state.search.robot_after_ms - state.search.started_ms) / 1000) : 20} сония ичида топилади` }) }}
            </p>

            <div class="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <!-- Kutishni xohlamagan — o'zi tanlasa doim ochiq "Avtoprav Robot" -->
              <button type="button" class="stage-btn stage-btn-main" :disabled="busy" @click="playRobot">
                <img src="/images/duel/robot-head.webp" alt="" class="w-7 h-7 -my-1 -ml-1">
                {{ i18n.t({ uz: 'Robot bilan hozir o\'ynash', kr: 'Робот билан ҳозир ўйнаш' }) }}
              </button>
              <button type="button" class="stage-btn" :disabled="busy" @click="cancel">
                {{ i18n.t({ uz: 'Bekor qilish', kr: 'Бекор қилиш' }) }}
              </button>
            </div>
          </section>

          <!-- ─────────── DO'STNI KUTISH ─────────── -->
          <section v-else-if="phase === 'waiting'" class="stage anim-in">
            <span class="stage-glow" aria-hidden="true"></span>
            <div class="flex justify-center"><GlossIcon icon="user-plus" tone="sky" :size="72" /></div>
            <h1 class="stage-title">{{ i18n.t({ uz: 'Do\'stingizni chaqiring', kr: 'Дўстингизни чақиринг' }) }}</h1>
            <p class="stage-sub max-w-md mx-auto">
              {{ i18n.t({ uz: 'Havolani yuboring — do\'stingiz ochishi bilan bellashuv boshlanadi.', kr: 'Ҳаволани юборинг — дўстингиз очиши билан беллашув бошланади.' }) }}
            </p>
            <div class="invite-code mt-6 tabular-nums">{{ state.code }}</div>
            <div class="invite-link mt-3 mx-auto">
              <AppIcon name="link" :size="15" class="shrink-0 opacity-80" />
              <span class="truncate flex-1 text-left">{{ inviteUrl(state.code!) }}</span>
              <button type="button" class="invite-copy" @click="copyLink">
                <AppIcon :name="copied ? 'check' : 'copy'" :size="15" />
                {{ copied ? i18n.t({ uz: 'Nusxalandi', kr: 'Нусхаланди' }) : i18n.t({ uz: 'Nusxa', kr: 'Нусха' }) }}
              </button>
            </div>
            <div class="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <button type="button" class="stage-btn stage-btn-main" @click="shareInvite(state.code!)">
                <AppIcon name="send" :size="17" /> {{ i18n.t({ uz: 'Telegramda yuborish', kr: 'Телеграмда юбориш' }) }}
              </button>
              <button type="button" class="stage-btn" :disabled="busy" @click="cancel">
                {{ i18n.t({ uz: 'Bekor qilish', kr: 'Бекор қилиш' }) }}
              </button>
            </div>
            <p class="stage-hint mt-5 max-w-md mx-auto">
              <AppIcon name="lightbulb" :size="15" class="shrink-0" />
              {{ i18n.t({ uz: 'Sahifada qolsangiz — birga boshlaysiz. Yopsangiz ham bo\'ladi: do\'stingiz o\'ynagach, siz keyinroq o\'ynaysiz. Havola 24 soat amal qiladi.', kr: 'Саҳифада қолсангиз — бирга бошлайсиз. Ёпсангиз ҳам бўлади: дўстингиз ўйнагач, сиз кейинроқ ўйнайсиз. Ҳавола 24 соат амал қилади.' }) }}
            </p>
          </section>

          <!-- ─────────── NAVBAT SIZDA (do'st o'ynab bo'lgan) ─────────── -->
          <section v-else-if="phase === 'ready'" class="stage anim-in">
            <span class="stage-glow" aria-hidden="true"></span>
            <div class="flex justify-center"><GlossIcon icon="target" tone="orange" :size="72" /></div>
            <h1 class="stage-title">
              {{ i18n.t({ uz: `${displayName(state.opponent)} bellashuvga qo'shildi!`, kr: `${displayName(state.opponent)} беллашувга қўшилди!` }) }}
            </h1>
            <p class="stage-sub">
              {{ i18n.t({ uz: `${state.question_count} ta savol, har biriga ${state.seconds_per_question} soniya. Tayyormisiz?`, kr: `${state.question_count} та савол, ҳар бирига ${state.seconds_per_question} сония. Тайёрмисиз?` }) }}
            </p>
            <button type="button" class="stage-btn stage-btn-main mt-6" :disabled="busy" @click="startRun">
              <AppIcon name="swords" :size="18" /> {{ i18n.t({ uz: 'Boshlash', kr: 'Бошлаш' }) }}
            </button>
          </section>

          <!-- ─────────── 3-2-1 ─────────── -->
          <section v-else-if="phase === 'countdown'" class="stage anim-in">
            <span class="stage-glow" aria-hidden="true"></span>
            <div class="stage-vs">
              <div class="stage-player">
                <span class="stage-avatar stage-avatar-lg">
                  <img v-if="state.me.avatar" :src="state.me.avatar" alt="" class="w-full h-full object-cover rounded-full">
                  <span v-else>{{ initial(state.me.name) }}</span>
                </span>
                <div class="stage-name">{{ i18n.t({ uz: 'Siz', kr: 'Сиз' }) }}</div>
              </div>
              <div :key="countdown" class="countdown-num tabular-nums">{{ countdown }}</div>
              <div class="stage-player">
                <span class="stage-avatar stage-avatar-lg" :class="{ 'stage-avatar-bot': state.opponent?.is_bot }">
                  <img v-if="state.opponent?.avatar" :src="state.opponent.avatar" alt="" class="w-full h-full object-cover rounded-full">
                  <img v-else-if="state.opponent?.is_bot" src="/images/duel/robot-head.webp" alt="" class="w-full h-full object-contain">
                  <span v-else>{{ initial(state.opponent?.name ?? '?') }}</span>
                </span>
                <div class="stage-name truncate max-w-[9rem]">{{ displayName(state.opponent) }}</div>
                <div v-if="state.opponent?.is_bot" class="stage-tag">
                  <AppIcon name="bot" :size="12" /> {{ i18n.t({ uz: 'Robot', kr: 'Робот' }) }} · {{ botLevelLabel(state.opponent.bot_level) }}
                </div>
              </div>
            </div>
            <p class="stage-sub mt-6">
              {{ i18n.t({ uz: `${state.question_count} savol · har biriga ${state.seconds_per_question} soniya`, kr: `${state.question_count} савол · ҳар бирига ${state.seconds_per_question} сония` }) }}
            </p>
          </section>

          <!-- ─────────── O'YIN ─────────── -->
          <template v-else-if="inGame">
            <!-- Hisob: men · raqib ("3-2-1" da yuqoridagi sahna o'zi ko'rsatadi) -->
            <div class="vs-card">
              <div class="vs-side">
                <div class="vs-avatar">
                  <img v-if="state.me.avatar" :src="state.me.avatar" alt="" class="w-full h-full object-cover rounded-full">
                  <span v-else>{{ initial(state.me.name) }}</span>
                  <span v-if="myEmote" :key="myEmoteKey" class="vs-emote"><GlossIcon :icon="emoteIcon(myEmote).icon" :tone="emoteIcon(myEmote).tone" :size="30" /></span>
                </div>
                <div class="min-w-0">
                  <div class="vs-name truncate">{{ i18n.t({ uz: 'Siz', kr: 'Сиз' }) }}</div>
                  <div class="vs-dots">
                    <span v-for="(d, i) in dots(state.me)" :key="i" class="vs-dot" :class="`vs-dot-${d}`"></span>
                  </div>
                </div>
              </div>

              <div class="vs-score tabular-nums">
                <span>{{ state.me.correct }}</span>
                <span class="vs-colon">:</span>
                <span>{{ state.opponent?.correct ?? 0 }}</span>
              </div>

              <div class="vs-side vs-side-r">
                <div class="vs-avatar" :class="{ 'vs-avatar-bot': state.opponent?.is_bot }">
                  <img v-if="state.opponent?.avatar" :src="state.opponent.avatar" alt="" class="w-full h-full object-cover rounded-full">
                  <img v-else-if="state.opponent?.is_bot" src="/images/duel/robot-head.webp" alt="" class="w-full h-full object-contain">
                  <span v-else>{{ initial(state.opponent?.name ?? '?') }}</span>
                  <span v-if="state.opponent?.emote" :key="state.opponent.emote_ms ?? 0" class="vs-emote"><GlossIcon :icon="emoteIcon(state.opponent.emote).icon" :tone="emoteIcon(state.opponent.emote).tone" :size="30" /></span>
                </div>
                <div class="min-w-0 text-right">
                  <div class="vs-name truncate">{{ displayName(state.opponent) }}</div>
                  <div v-if="state.opponent?.is_bot" class="hidden sm:inline-flex items-center gap-1 text-2xs font-semibold whitespace-nowrap" style="color: rgba(255,255,255,.85);">
                    <AppIcon name="bot" :size="12" /> {{ i18n.t({ uz: 'Robot', kr: 'Робот' }) }} · {{ botLevelLabel(state.opponent.bot_level) }}
                  </div>
                  <div class="vs-dots justify-end">
                    <span v-for="(d, i) in dots(state.opponent)" :key="i" class="vs-dot" :class="`vs-dot-${d}`"></span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Savol -->
            <section v-if="phase === 'playing' && state.turn?.question" :key="state.turn.position" class="card q-card p-4 sm:p-6 anim-in">
              <div class="flex items-center gap-3 mb-3">
                <span class="text-sm font-semibold tabular-nums" style="color: var(--text-2);">
                  {{ state.turn.position }}<span style="color: var(--text-4);"> / {{ state.question_count }}</span>
                </span>
                <div class="timer flex-1" :class="{ 'timer-low': timeFrac < 0.3 }">
                  <div class="timer-fill" :style="{ width: `${timeFrac * 100}%` }"></div>
                </div>
                <span class="text-sm font-semibold tabular-nums w-8 text-right"
                      :style="{ color: timeFrac < 0.3 ? 'var(--danger-ink)' : 'var(--text-2)' }">
                  {{ Math.ceil(remainingMs / 1000) }}
                </span>
              </div>

              <h1 class="text-lg sm:text-xl font-semibold leading-snug" style="color: var(--text-1);">{{ state.turn.question.text }}</h1>

              <img v-if="state.turn.question.image" :src="state.turn.question.image"
                   :alt="i18n.t({ uz: 'Savol rasmi', kr: 'Савол расми' })"
                   class="mt-3 w-full rounded-xl border max-h-[36vh] sm:max-h-[300px] object-contain"
                   style="background: var(--surface-inset); border-color: var(--border-soft);">

              <div class="mt-4 space-y-2">
                <button v-for="(o, i) in state.turn.question.options" :key="o.id" type="button"
                        class="d-opt" :class="`d-opt-${optionState(o.id)}`"
                        :disabled="sending || !!feedback" @click="choose(o.id)">
                  <span class="d-letter">{{ String.fromCharCode(65 + i) }}</span>
                  <span class="flex-1 text-left text-sm sm:text-base leading-snug">{{ o.text }}</span>
                  <AppIcon v-if="optionState(o.id) === 'correct'" name="check" :size="20" class="shrink-0" />
                  <AppIcon v-else-if="optionState(o.id) === 'wrong'" name="x" :size="20" class="shrink-0" />
                </button>
              </div>

              <div v-if="feedback && feedback.selected_option_id === null" class="mt-3 text-sm font-medium text-center" style="color: var(--danger-ink);">
                <AppIcon name="timer" :size="15" class="inline -mt-0.5" /> {{ i18n.t({ uz: 'Vaqt tugadi', kr: 'Вақт тугади' }) }}
              </div>
            </section>

            <!-- Men tugatdim, raqib yechmoqda -->
            <section v-else-if="phase === 'waiting_opponent'" class="card p-8 text-center anim-in">
              <div class="flex justify-center"><GlossIcon icon="hourglass" tone="sky" :size="60" /></div>
              <h2 class="mt-3 text-lg font-bold" style="color: var(--text-1);">
                {{ i18n.t({ uz: 'Siz tugatdingiz!', kr: 'Сиз тугатдингиз!' }) }}
              </h2>
              <p v-if="state.opponent?.started" class="mt-1 text-sm tabular-nums" style="color: var(--text-3);">
                {{ i18n.t({ uz: `Raqib yechmoqda: ${state.opponent.answered}/${state.question_count}`, kr: `Рақиб ечмоқда: ${state.opponent.answered}/${state.question_count}` }) }}
              </p>
              <p v-else class="mt-1 text-sm max-w-sm mx-auto" style="color: var(--text-3);">
                {{ i18n.t({ uz: 'Do\'stingiz hali o\'ynamadi. Natija u o\'ynagach chiqadi — sahifani yopishingiz mumkin.', kr: 'Дўстингиз ҳали ўйнамади. Натижа у ўйнагач чиқади — саҳифани ёпишингиз мумкин.' }) }}
              </p>
            </section>

            <!-- Emojilar -->
            <div class="flex justify-center gap-2">
              <button v-for="e in emotes" :key="e.key" type="button" class="emote-btn" :aria-label="e.label" :title="e.label" @click="sendEmote(e.key)">
                <GlossIcon :icon="e.icon" :tone="e.tone" :size="34" />
              </button>
            </div>
          </template>

          <!-- ─────────── NATIJA ─────────── -->
          <template v-else-if="phase === 'finished' && result">
            <section class="card result-card p-6 sm:p-10 text-center anim-in" :class="`result-${result.result}`">
              <img v-if="result.result === 'win'" src="/images/duel/trophy-hero.webp" alt="" width="640" height="534" class="w-44 h-auto mx-auto -mt-2 result-art">
              <div v-else class="flex justify-center">
                <GlossIcon :icon="result.result === 'draw' ? 'handshake' : 'flag'" :tone="result.result === 'draw' ? 'slate' : 'rose'" :size="76" />
              </div>
              <h1 class="mt-3 text-2xl sm:text-3xl font-extrabold" style="color: var(--text-1);">{{ resultTitle }}</h1>

              <div class="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3 max-w-md mx-auto">
                <div class="min-w-0">
                  <div class="text-xs font-medium truncate" style="color: var(--text-3);">{{ i18n.t({ uz: 'Siz', kr: 'Сиз' }) }}</div>
                  <div class="text-4xl font-extrabold tabular-nums" style="color: var(--text-1);">{{ result.me.correct }}</div>
                  <div class="text-xs tabular-nums" style="color: var(--text-4);">{{ formatMs(result.me.total_ms) }}</div>
                </div>
                <div class="text-2xl font-bold" style="color: var(--text-4);">:</div>
                <div class="min-w-0">
                  <div class="text-xs font-medium truncate" style="color: var(--text-3);">{{ displayName(state.opponent) }}</div>
                  <div class="text-4xl font-extrabold tabular-nums" style="color: var(--text-1);">{{ result.opponent?.correct ?? 0 }}</div>
                  <div class="text-xs tabular-nums" style="color: var(--text-4);">{{ result.opponent ? formatMs(result.opponent.total_ms) : '—' }}</div>
                </div>
              </div>

              <p v-if="result.me.showed_up === false" class="mt-4 text-sm" style="color: var(--text-3);">
                {{ i18n.t({ uz: 'Siz 24 soat ichida o\'ynamadingiz — bellashuv yopildi. Kubok kamaymadi.', kr: 'Сиз 24 соат ичида ўйнамадингиз — беллашув ёпилди. Кубок камаймади.' }) }}
              </p>
              <p v-else-if="result.opponent && !result.opponent.showed_up" class="mt-4 text-sm" style="color: var(--text-3);">
                {{ i18n.t({ uz: 'Raqib 24 soat ichida o\'ynamadi.', kr: 'Рақиб 24 соат ичида ўйнамади.' }) }}
              </p>
              <p v-else-if="result.result !== 'draw' && result.me.correct === (result.opponent?.correct ?? -1)" class="mt-4 text-sm" style="color: var(--text-3);">
                {{ i18n.t({ uz: 'To\'g\'ri javoblar teng — tezroq yechgan yutdi.', kr: 'Тўғри жавоблар тенг — тезроқ ечган ютди.' }) }}
              </p>

              <div class="mt-5 flex flex-wrap gap-2 justify-center">
                <!-- 0 bo'lsa chip yo'q: "+0 kubok"ni yashil qilib ko'rsatish g'alati edi
                     (0 kubokli o'yinchi yutqazganda kubok kamaymaydi). -->
                <span v-if="result.trophies_delta !== 0" class="badge" :class="result.trophies_delta > 0 ? 'badge-success' : 'badge-danger'">
                  <AppIcon name="trophy" :size="13" class="inline -mt-0.5" /> {{ result.trophies_delta > 0 ? '+' : '' }}{{ result.trophies_delta }} {{ i18n.t({ uz: 'kubok', kr: 'кубок' }) }}
                </span>
                <span v-if="result.xp_awarded > 0" class="badge badge-info"><AppIcon name="sparkles" :size="13" class="inline -mt-0.5" /> +{{ result.xp_awarded }} XP</span>
              </div>

              <div class="mt-7 flex flex-col sm:flex-row gap-2 justify-center">
                <button type="button" class="btn-primary btn-lg" :disabled="busy" @click="startNew('search')">
                  <AppIcon name="swords" :size="18" /> {{ i18n.t({ uz: 'Yana o\'ynash', kr: 'Яна ўйнаш' }) }}
                </button>
                <button type="button" class="btn-soft btn-lg" :disabled="busy" @click="startNew('invite')">
                  <AppIcon name="user-plus" :size="18" /> {{ i18n.t({ uz: 'Do\'stni chaqirish', kr: 'Дўстни чақириш' }) }}
                </button>
              </div>
            </section>

            <section class="card p-4 sm:p-6">
              <button type="button" class="w-full flex items-center justify-between text-left font-semibold" style="color: var(--text-1);"
                      :aria-expanded="showReview" @click="showReview = !showReview">
                {{ i18n.t({ uz: 'Savollar va to\'g\'ri javoblar', kr: 'Саволлар ва тўғри жавоблар' }) }}
                <AppIcon :name="showReview ? 'chev-u' : 'chev-d'" :size="18" />
              </button>
              <ol v-if="showReview" class="mt-4 space-y-4">
                <li v-for="r in result.review" :key="r.position" class="review-item">
                  <div class="flex items-start gap-2">
                    <span class="review-badge" :class="r.my_correct ? 'ok' : 'bad'">{{ r.position }}</span>
                    <div class="min-w-0 flex-1">
                      <div class="text-sm font-medium leading-snug" style="color: var(--text-1);">{{ r.question?.text }}</div>
                      <img v-if="r.question?.image" :src="r.question.image" alt="" loading="lazy"
                           class="mt-2 rounded-lg max-h-40 object-contain" style="background: var(--surface-inset);">
                      <ul class="mt-2 space-y-1">
                        <li v-for="o in r.question?.options ?? []" :key="o.id" class="text-sm flex items-start gap-1.5"
                            :style="{ color: o.is_correct ? 'var(--ok-ink)' : (o.id === r.my_option_id ? 'var(--danger-ink)' : 'var(--text-3)') }">
                          <AppIcon v-if="o.is_correct" name="check" :size="15" class="mt-0.5 shrink-0" />
                          <AppIcon v-else-if="o.id === r.my_option_id" name="x" :size="15" class="mt-0.5 shrink-0" />
                          <span v-else class="w-[15px] shrink-0"></span>
                          <span :class="{ 'font-medium': o.is_correct }">{{ o.text }}</span>
                        </li>
                      </ul>
                      <div class="mt-1.5 text-xs" style="color: var(--text-4);">
                        <span v-if="r.my_option_id === null" class="inline-flex items-center gap-1 mr-2"><AppIcon name="timer" :size="13" /> {{ i18n.t({ uz: 'Javob berilmadi', kr: 'Жавоб берилмади' }) }}</span>
                        <span class="inline-flex items-center gap-1">{{ i18n.t({ uz: 'Raqib', kr: 'Рақиб' }) }}:
                          <AppIcon :name="r.opponent_correct ? 'check' : 'x'" :size="14" :style="{ color: r.opponent_correct ? 'var(--ok-ink)' : 'var(--danger-ink)' }" />
                        </span>
                      </div>
                      <!-- AI tushuntirish: Premium'da izoh natija bilan birga keladi,
                           bepulda qulf. Eski server javobida belgi yo'q — qulf. -->
                      <AiExplain v-if="r.question" class="mt-2.5"
                                 :uz="r.question.explanation_uz" :kr="r.question.explanation_kr"
                                 :locked="result.explanations_locked !== false" />
                    </div>
                  </div>
                </li>
              </ol>
            </section>
          </template>

          <!-- ─────────── BEKOR QILINGAN ─────────── -->
          <section v-else-if="phase === 'cancelled'" class="card p-8 text-center">
            <div class="flex justify-center"><GlossIcon icon="ban" tone="slate" :size="60" /></div>
            <h1 class="mt-3 text-lg font-bold" style="color: var(--text-1);">
              {{ i18n.t({ uz: 'Bellashuv bekor qilindi', kr: 'Беллашув бекор қилинди' }) }}
            </h1>
            <div class="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
              <button type="button" class="btn-primary" :disabled="busy" @click="startNew('search')">
                <AppIcon name="swords" :size="17" /> {{ i18n.t({ uz: 'Raqib topish', kr: 'Рақиб топиш' }) }}
              </button>
              <NuxtLink to="/bellashuv" class="btn-soft">{{ i18n.t({ uz: 'Bellashuvlar', kr: 'Беллашувлар' }) }}</NuxtLink>
            </div>
          </section>
        </template>
      </div>
    </div>
    <GuestNameModal :open="nameGate.open" @saved="nameGate.saved" @close="nameGate.cancel" />
  </ClientOnly>
</template>

<style scoped>
.duel-chip {
  display: inline-flex; align-items: center; gap: 0.375rem;
  height: 2.5rem; padding: 0 0.75rem; border-radius: 0.75rem;
  background: var(--surface); border: 1px solid var(--border-soft);
  color: var(--text-3); font-size: 0.875rem; box-shadow: var(--shadow-soft);
}
.duel-chip-btn { color: var(--text-2); font-weight: 500; }
.duel-chip-btn:hover { background: var(--surface-hover); }

.duel-alert {
  display: flex; align-items: center; gap: 0.5rem;
  padding: 0.75rem 1rem; border-radius: 0.875rem; font-size: 0.875rem;
  background: var(--danger-soft); color: var(--danger-ink);
}

.anim-in { animation: duel-in 0.28s ease-out; }
@keyframes duel-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

/* ── Sahna: qidiruv, taklif, "3-2-1" — lobbidagi bosh karta bilan bir uslub ── */
.stage {
  position: relative; overflow: hidden; isolation: isolate; text-align: center;
  padding: 2rem 1.25rem 1.75rem; border-radius: 1.75rem; color: #fff;
  background: linear-gradient(118deg, #2453e4 0%, #3360f2 38%, #4c5ff3 66%, #7a5cf4 100%);
  box-shadow: 0 24px 48px -24px rgba(36, 83, 228, 0.55);
}
@media (min-width: 640px) { .stage { padding: 2.5rem 2.5rem 2.25rem; } }
.stage-glow {
  position: absolute; z-index: -1; inset: -50% -20% auto auto; width: 80%; height: 150%;
  background: radial-gradient(closest-side, rgba(255, 255, 255, 0.2), transparent 70%);
}
.stage::before {
  content: ''; position: absolute; z-index: -1; width: 18rem; height: 18rem; left: -6rem; bottom: -10rem;
  border-radius: 2rem; transform: rotate(24deg);
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0));
}
.stage h1 { color: #fff; }
.stage-title { margin-top: 1.25rem; font-size: 1.5rem; font-weight: 800; letter-spacing: -0.02em; }
@media (min-width: 640px) { .stage-title { font-size: 1.75rem; } }
.stage-sub { margin-top: 0.4rem; font-size: 0.9375rem; opacity: 0.9; }
.stage-hint {
  display: flex; align-items: center; justify-content: center; gap: 0.5rem;
  margin-top: 0.75rem; font-size: 0.8125rem; opacity: 0.9;
}
.stage-vs { display: flex; align-items: center; justify-content: center; gap: 1.25rem; }
@media (min-width: 640px) { .stage-vs { gap: 2.5rem; } }
.stage-player { display: flex; flex-direction: column; align-items: center; gap: 0.6rem; min-width: 0; }
.stage-name { font-size: 0.9375rem; font-weight: 700; }
.stage-tag {
  display: inline-flex; align-items: center; gap: 0.25rem; margin-top: -0.25rem;
  padding: 0.15rem 0.55rem; border-radius: 9999px; font-size: 0.6875rem; font-weight: 600;
  background: rgba(255, 255, 255, 0.18);
}
.stage-avatar {
  position: relative; width: 4.25rem; height: 4.25rem; border-radius: 9999px;
  display: grid; place-items: center; font-size: 1.5rem; font-weight: 800;
  background: linear-gradient(160deg, #ffffff, #dfe6ff); color: #2453e4;
  box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.25), 0 12px 24px -10px rgba(10, 20, 80, 0.6);
}
.stage-avatar-lg { width: 5.25rem; height: 5.25rem; font-size: 1.875rem; }
.stage-avatar-bot { padding: 3px; overflow: hidden; }
.stage-slot-wrap { width: 7.5rem; height: 7.5rem; display: grid; place-items: center; }
.stage-slot {
  width: 4.25rem; height: 4.25rem; border-radius: 9999px; display: grid; place-items: center;
  border: 2px dashed rgba(255, 255, 255, 0.55); background: rgba(255, 255, 255, 0.1);
  animation: slot 1.6s ease-in-out infinite;
}
@keyframes slot { 0%, 100% { transform: scale(1); opacity: 0.85; } 50% { transform: scale(1.06); opacity: 1; } }
.stage-vs-badge {
  flex-shrink: 0; width: 3rem; height: 3rem; border-radius: 9999px; display: grid; place-items: center;
  font-weight: 900; font-size: 1rem; letter-spacing: 0.02em; color: #2453e4;
  background: linear-gradient(160deg, #ffe9a3, #ffc53d); box-shadow: 0 10px 20px -10px rgba(0, 0, 0, 0.5);
  margin-bottom: 1.75rem;
}
.stage-track { height: 0.5rem; max-width: 22rem; margin: 1.5rem auto 0; border-radius: 9999px; background: rgba(255, 255, 255, 0.2); overflow: hidden; }
.stage-fill { height: 100%; border-radius: 9999px; background: #fff; transition: width 0.1s linear; }
.stage-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.55rem;
  height: 3.25rem; padding: 0 1.5rem; border-radius: 0.95rem; white-space: nowrap;
  font-weight: 700; font-size: 1rem; color: #fff;
  background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.26);
  transition: transform 0.12s, background 0.15s;
}
.stage-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.24); }
.stage-btn:active:not(:disabled) { transform: scale(0.98); }
.stage-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.stage-btn-main { background: #fff; color: #2453e4; border-color: #fff; box-shadow: 0 10px 24px -12px rgba(9, 20, 70, 0.6); }
.stage-btn-main:hover:not(:disabled) { background: #f2f5ff; }
.stage .countdown-num { background: none; -webkit-background-clip: border-box; background-clip: border-box; color: #fff; text-shadow: 0 10px 30px rgba(10, 20, 80, 0.45); margin-bottom: 1.75rem; }
.stage .radar-ring { border-color: rgba(255, 255, 255, 0.85); }
.stage .radar { width: 7.5rem; height: 7.5rem; }

/* ── Qidiruv radari ── */
.radar { position: relative; width: 8.5rem; height: 8.5rem; display: grid; place-items: center; }
.radar-ring {
  position: absolute; inset: 0; border-radius: 9999px;
  border: 2px solid var(--primary); opacity: 0;
  animation: radar 2.4s ease-out infinite;
}
.radar-ring.r2 { animation-delay: 0.8s; }
.radar-ring.r3 { animation-delay: 1.6s; }
@keyframes radar { 0% { transform: scale(0.45); opacity: 0.7; } 100% { transform: scale(1.15); opacity: 0; } }
.radar-me {
  position: relative; width: 4.25rem; height: 4.25rem; border-radius: 9999px;
  display: grid; place-items: center; font-size: 1.5rem; font-weight: 700;
  background: var(--grad-hero); color: #fff; box-shadow: var(--shadow-lift);
}

/* ── Taklif ── */
.invite-code {
  display: inline-block; padding: 0.55rem 1.4rem 0.55rem 1.65rem; border-radius: 1rem;
  font-size: 2rem; font-weight: 800; letter-spacing: 0.25em; color: #fff;
  background: rgba(255, 255, 255, 0.14); border: 1px solid rgba(255, 255, 255, 0.3);
}
.invite-link {
  display: flex; align-items: center; gap: 0.5rem; max-width: 26rem;
  padding: 0.375rem 0.375rem 0.375rem 0.875rem; border-radius: 0.875rem;
  background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.2);
  color: #fff; font-size: 0.875rem;
}
.invite-copy {
  display: inline-flex; align-items: center; gap: 0.25rem; flex-shrink: 0;
  height: 2rem; padding: 0 0.625rem; border-radius: 0.5rem;
  background: var(--surface); color: var(--text-1); font-weight: 600; font-size: 0.8125rem;
  box-shadow: var(--shadow-soft);
}

/* ── Hisob kartasi ── */
.vs-card {
  display: flex; align-items: center; gap: 0.75rem; padding: 0.875rem 1rem; border-radius: 1.25rem; color: #fff;
  background: linear-gradient(118deg, #2453e4 0%, #3360f2 45%, #7a5cf4 100%);
  box-shadow: 0 16px 32px -20px rgba(36, 83, 228, 0.6);
}
.vs-side { flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.625rem; }
.vs-side-r { flex-direction: row-reverse; }
.vs-avatar {
  position: relative; flex-shrink: 0; width: 2.75rem; height: 2.75rem; border-radius: 9999px;
  display: grid; place-items: center; font-weight: 800; font-size: 1.125rem;
  background: linear-gradient(160deg, #ffffff, #dfe6ff); color: #2453e4;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.25);
}
.vs-avatar-bot { background: linear-gradient(160deg, #eef2ff, #dbe4ff); overflow: hidden; padding: 2px; }
.vs-emote {
  position: absolute; top: -1.2rem; right: -0.9rem; z-index: 2;
  animation: emote 2.4s ease-out forwards;
}
@keyframes emote { 0% { transform: scale(0.4); opacity: 0; } 15% { transform: scale(1.2); opacity: 1; } 80% { opacity: 1; } 100% { transform: translateY(-8px); opacity: 0; } }
.vs-name { font-size: 0.875rem; font-weight: 700; color: #fff; }
.vs-dots { display: flex; gap: 3px; margin-top: 0.375rem; flex-wrap: wrap; }
.vs-dot { width: 0.5rem; height: 0.5rem; border-radius: 9999px; background: rgba(255, 255, 255, 0.28); }
.vs-dot-correct { background: #4ade80; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.5); }
.vs-dot-wrong { background: #fb7185; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.5); }
.vs-score { display: flex; align-items: baseline; gap: 0.3rem; font-size: 1.9rem; font-weight: 900; color: #fff; }
.vs-colon { opacity: 0.6; font-weight: 600; }

.countdown-num {
  margin: 0.5rem 0; font-size: 5.5rem; line-height: 1; font-weight: 900;
  background: var(--grad-hero); -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: pop 0.9s ease-out;
}
@keyframes pop { 0% { transform: scale(1.6); opacity: 0; } 30% { transform: scale(1); opacity: 1; } 100% { transform: scale(0.9); opacity: 0.6; } }

/* ── Taymer ── */
.timer { height: 0.5rem; border-radius: 9999px; background: var(--surface-inset); overflow: hidden; }
.timer-fill { height: 100%; border-radius: 9999px; background: var(--grad-progress); transition: width 0.1s linear; }
.timer-low .timer-fill { background: var(--danger); }

/* ── Variantlar ── */
.d-opt {
  width: 100%; display: flex; align-items: center; gap: 0.75rem;
  padding: 0.75rem 0.875rem; border-radius: 0.875rem;
  border: 1.5px solid var(--border-soft); background: var(--surface); color: var(--text-1);
  transition: border-color 0.15s, background 0.15s, transform 0.1s, opacity 0.15s;
}
/* Faqat sichqonchali qurilmada: telefonda :hover bosilgandan keyin "yopishib"
   qoladi va keyingi savolning o'sha joydagi varianti tanlangandek ko'rinardi. */
@media (hover: hover) {
  .d-opt:not(:disabled):hover { border-color: var(--primary); background: var(--primary-soft); }
}
.d-opt:not(:disabled):active { transform: scale(0.99); }
.d-letter {
  flex-shrink: 0; width: 2rem; height: 2rem; border-radius: 0.625rem;
  display: grid; place-items: center; font-weight: 700; font-size: 0.875rem;
  background: var(--primary-soft); color: var(--primary-ink);
}
.d-opt-picked { border-color: var(--primary); background: var(--primary-soft); }
.d-opt-correct { border-color: var(--ok); background: color-mix(in srgb, var(--ok) 14%, var(--surface)); color: var(--ok-ink); }
.d-opt-correct .d-letter { background: var(--ok); color: #fff; }
.d-opt-wrong { border-color: var(--danger); background: var(--danger-soft); color: var(--danger-ink); animation: shake 0.35s; }
.d-opt-wrong .d-letter { background: var(--danger); color: #fff; }
.d-opt-dim { opacity: 0.55; }
@keyframes shake { 0%, 100% { transform: none; } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }

.emote-btn {
  display: grid; place-items: center; width: 2.9rem; height: 2.9rem; border-radius: 9999px;
  background: var(--surface); border: 1px solid var(--border-soft); box-shadow: var(--shadow-soft);
  transition: transform 0.1s;
}
.emote-btn:hover { transform: translateY(-1px); }
.emote-btn:active { transform: scale(0.9); }

/* ── Natija ── */
.result-art { filter: drop-shadow(0 14px 18px rgba(36, 83, 228, 0.25)); }
.result-win { background: linear-gradient(180deg, color-mix(in srgb, var(--warn) 16%, var(--surface)) 0%, var(--surface) 60%); }
.review-badge {
  flex-shrink: 0; width: 1.625rem; height: 1.625rem; border-radius: 0.5rem;
  display: grid; place-items: center; font-size: 0.75rem; font-weight: 700; color: #fff;
}
.review-badge.ok { background: var(--ok); }
.review-badge.bad { background: var(--danger); }
.review-item + .review-item { padding-top: 1rem; border-top: 1px solid var(--divider); }

@media (prefers-reduced-motion: reduce) {
  .radar-ring, .countdown-num, .anim-in, .d-opt-wrong, .vs-emote { animation: none; }
  .radar-ring { opacity: 0.3; }
}
</style>
