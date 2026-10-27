<script setup lang="ts">
import type { DuelState, DuelSummary } from '~/composables/useDuel'

definePageMeta({ middleware: 'auth' })

const i18n = useI18n()
const auth = useAuthStore()
const { botLevelLabel, displayName, errorText, onSession } = useDuel()

useHead({ title: () => i18n.t({ uz: 'Bellashuv — onlayn raqib bilan test', kr: 'Беллашув — онлайн рақиб билан тест' }) })

interface Board {
  top: { rank: number, id: number, name: string, avatar: string | null, trophies: number, is_me: boolean }[]
  me: { trophies: number, rank: number | null, is_guest: boolean }
}

const summary = ref<DuelSummary | null>(null)
const board = ref<Board | null>(null)
const busy = ref<'search' | 'invite' | null>(null)
const error = ref('')
const limitReached = ref(false)
const boardRef = ref<HTMLElement | null>(null)

onMounted(() => onSession(async () => {
  const [s, b] = await Promise.allSettled([
    apiFetch<DuelSummary>('/duels/me'),
    apiFetch<Board>('/duels/leaderboard'),
  ])
  if (s.status === 'fulfilled') summary.value = s.value
  if (b.status === 'fulfilled') board.value = b.value
}))

const questions = computed(() => summary.value?.settings.questions ?? 10)
const seconds = computed(() => summary.value?.settings.seconds_per_question ?? 20)
const searchSeconds = computed(() => summary.value?.settings.search_seconds ?? 20)
const limit = computed(() => summary.value?.today.limit ?? null)
const used = computed(() => summary.value?.today.used ?? 0)
const left = computed(() => limit.value === null ? null : Math.max(0, limit.value - used.value))
const outOfDuels = computed(() => left.value === 0 && !summary.value?.open_duel_id)

// Ismsiz mehmon avval ismini yozadi — raqib uni "Mehmon" emas, ismi bilan ko'rsin
const nameGate = reactive(useGuestNameGate())

function start(kind: 'search' | 'invite') {
  if (busy.value) return
  if (summary.value?.open_duel_id) return navigateTo(`/bellashuv/${summary.value.open_duel_id}`)
  nameGate.guard(() => begin(kind))
}

async function begin(kind: 'search' | 'invite') {
  busy.value = kind
  error.value = ''
  limitReached.value = false
  try {
    const s = await apiFetch<DuelState>(`/duels/${kind}`, { method: 'POST' })
    await navigateTo(`/bellashuv/${s.id}`)
  }
  catch (e: any) {
    if (e?.data?.code === 'duel_limit_reached') limitReached.value = true
    error.value = errorText(e, { uz: 'Bellashuv boshlanmadi. Qayta urining.', kr: 'Беллашув бошланмади. Қайта урининг.' })
  }
  finally {
    busy.value = null
  }
}

function scrollToBoard() {
  boardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function initial(name: string) {
  return (name || '?').trim().charAt(0).toUpperCase()
}

const features = computed(() => [
  {
    icon: 'search', tone: 'blue' as const, cls: 'feat-blue',
    title: i18n.t({ uz: 'Raqib topiladi', kr: 'Рақиб топилади' }),
    text: i18n.t({ uz: 'Onlayn o\'yinchilar orasidan yoki do\'stingiz bilan — kutib qolmaysiz.', kr: 'Онлайн ўйинчилар орасидан ёки дўстингиз билан — кутиб қолмайсиз.' }),
    action: () => start('search'),
    label: i18n.t({ uz: 'Raqib topish', kr: 'Рақиб топиш' }),
  },
  {
    icon: 'zap', tone: 'orange' as const, cls: 'feat-orange',
    title: i18n.t({ uz: 'Bir xil savollar', kr: 'Бир хил саволлар' }),
    text: i18n.t({ uz: 'Ikkalangizga bir xil savollar. Raqibning natijasi jonli ko\'rinadi.', kr: 'Иккалангизга бир хил саволлар. Рақибнинг натижаси жонли кўринади.' }),
    action: () => start('invite'),
    label: i18n.t({ uz: 'Do\'stni chaqirish', kr: 'Дўстни чақириш' }),
  },
  {
    icon: 'trophy', tone: 'green' as const, cls: 'feat-green',
    title: i18n.t({ uz: 'Kubok yig\'ing', kr: 'Кубок йиғинг' }),
    text: i18n.t({ uz: 'Ko\'p topgan yutadi, teng bo\'lsa — tezroq yechgan. G\'alaba uchun kubok va XP.', kr: 'Кўп топган ютади, тенг бўлса — тезроқ ечган. Ғалаба учун кубок ва XP.' }),
    action: scrollToBoard,
    label: i18n.t({ uz: 'Reytingni ko\'rish', kr: 'Рейтингни кўриш' }),
  },
])

const resultMeta = (r: 'win' | 'lose' | 'draw') => r === 'win'
  ? { label: i18n.t({ uz: 'G\'alaba', kr: 'Ғалаба' }), icon: 'trophy', tone: 'green' as const }
  : r === 'draw'
    ? { label: i18n.t({ uz: 'Durang', kr: 'Дуранг' }), icon: 'handshake', tone: 'slate' as const }
    : { label: i18n.t({ uz: 'Mag\'lubiyat', kr: 'Мағлубият' }), icon: 'flag', tone: 'rose' as const }
</script>

<template>
  <!-- Mobilda pt-16: menyu va qo'ng'iroq tugmalari (fixed top-3) bosh kartaning burchaklarini to'smasin -->
  <div class="mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-8 xl:px-10 pt-16 md:pt-8 pb-16 md:pb-12">
    <!-- ── Bosh karta ── -->
    <section class="duel-hero">
      <span class="hero-glow" aria-hidden="true"></span>
      <span class="hero-shape s1" aria-hidden="true"></span>
      <span class="hero-shape s2" aria-hidden="true"></span>

      <div class="hero-grid">
        <div class="hero-copy">
          <span class="hero-pill">
            <AppIcon name="swords" :size="14" />
            {{ i18n.t({ uz: 'Yangi', kr: 'Янги' }) }}
          </span>
          <h1 class="mt-3 text-3xl sm:text-[2.6rem] font-extrabold tracking-tightish leading-tight">
            {{ i18n.t({ uz: 'Bellashuv', kr: 'Беллашув' }) }}
          </h1>
          <p class="mt-2 text-base sm:text-lg leading-relaxed opacity-95 max-w-[34rem]">
            {{ i18n.t({
              uz: `Onlayn raqib bilan bir xil ${questions} ta savol. Har biriga ${seconds} soniya. Kim ko'p topadi — o'sha yutadi!`,
              kr: `Онлайн рақиб билан бир хил ${questions} та савол. Ҳар бирига ${seconds} сония. Ким кўп топади — ўша ютади!`,
            }) }}
          </p>

          <div class="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
            <NuxtLink v-if="summary?.open_duel_id" :to="`/bellashuv/${summary.open_duel_id}`" class="hero-btn hero-btn-main">
              <AppIcon name="play" :size="18" />
              {{ i18n.t({ uz: 'Bellashuvni davom ettirish', kr: 'Беллашувни давом эттириш' }) }}
            </NuxtLink>
            <template v-else>
              <button type="button" class="hero-btn hero-btn-main" :disabled="!!busy || outOfDuels" @click="start('search')">
                <AppIcon name="swords" :size="19" />
                {{ busy === 'search' ? i18n.t({ uz: 'Boshlanmoqda…', kr: 'Бошланмоқда…' }) : i18n.t({ uz: 'Raqib topish', kr: 'Рақиб топиш' }) }}
              </button>
              <button type="button" class="hero-btn" :disabled="!!busy || outOfDuels" @click="start('invite')">
                <AppIcon name="user-plus" :size="18" />
                {{ i18n.t({ uz: 'Do\'stni chaqirish', kr: 'Дўстни чақириш' }) }}
              </button>
            </template>
          </div>

          <p class="hero-hint">
            <AppIcon name="lightbulb" :size="15" class="shrink-0" />
            {{ i18n.t({
              uz: `Raqib ${searchSeconds} soniya ichida topiladi — kutib qolmaysiz.`,
              kr: `Рақиб ${searchSeconds} сония ичида топилади — кутиб қолмайсиз.`,
            }) }}
          </p>
        </div>

        <img src="/images/duel/trophy-hero.webp" alt="" aria-hidden="true" width="640" height="534"
             class="hero-art" decoding="async" fetchpriority="high">

        <!-- Kubok va natijalar -->
        <div class="hero-stats">
          <div class="flex items-center justify-center gap-2.5">
            <img src="/images/duel/trophy.webp" alt="" aria-hidden="true" width="240" height="196" class="w-11 h-auto">
            <span class="text-[2.5rem] leading-none font-extrabold tabular-nums">{{ summary?.trophies ?? auth.user?.duel_trophies ?? 0 }}</span>
          </div>
          <div class="text-center text-sm opacity-90 mt-1">{{ i18n.t({ uz: 'Kubok', kr: 'Кубок' }) }}</div>
          <div class="grid grid-cols-3 mt-5 text-center">
            <div>
              <div class="text-xl font-bold tabular-nums">{{ summary?.wins ?? 0 }}</div>
              <div class="text-xs opacity-85 mt-0.5">{{ i18n.t({ uz: 'G\'alaba', kr: 'Ғалаба' }) }}</div>
            </div>
            <div>
              <div class="text-xl font-bold tabular-nums">{{ summary?.draws ?? 0 }}</div>
              <div class="text-xs opacity-85 mt-0.5">{{ i18n.t({ uz: 'Durang', kr: 'Дуранг' }) }}</div>
            </div>
            <div>
              <div class="text-xl font-bold tabular-nums">{{ summary?.losses ?? 0 }}</div>
              <div class="text-xs opacity-85 mt-0.5">{{ i18n.t({ uz: 'Mag\'lubiyat', kr: 'Мағлубият' }) }}</div>
            </div>
          </div>
          <div v-if="summary" class="stats-foot">
            <AppIcon :name="left === null ? 'crown' : 'ticket'" :size="14" />
            <template v-if="left !== null">{{ i18n.t({ uz: `Bugun yana ${left} ta bepul bellashuv`, kr: `Бугун яна ${left} та бепул беллашув` }) }}</template>
            <template v-else>{{ i18n.t({ uz: 'Premium — cheksiz bellashuv', kr: 'Премиум — чексиз беллашув' }) }}</template>
          </div>
        </div>
      </div>
    </section>

    <!-- Mehmon ismi: raqib "Mehmon" emas, ismini ko'rsin (faqat mehmonga) -->
    <GuestNameCard class="mt-4" />
    <GuestNameModal :open="nameGate.open" @saved="nameGate.saved" @close="nameGate.cancel" />

    <!-- Xato / limit -->
    <div v-if="error || outOfDuels" class="notice mt-4" role="status">
      <GlossIcon :icon="outOfDuels || limitReached ? 'crown' : 'alert'" :tone="outOfDuels || limitReached ? 'gold' : 'rose'" :size="42" />
      <div class="flex-1 min-w-[12rem] text-sm" style="color: var(--text-2);">
        <template v-if="outOfDuels || limitReached">
          <div class="font-semibold" style="color: var(--text-1);">
            {{ i18n.t({ uz: 'Bugungi bepul bellashuvlar tugadi', kr: 'Бугунги бепул беллашувлар тугади' }) }}
          </div>
          {{ i18n.t({ uz: 'Ertaga yana o\'ynaysiz yoki Premium bilan hozir cheksiz davom eting.', kr: 'Эртага яна ўйнайсиз ёки Премиум билан ҳозир чексиз давом этинг.' }) }}
        </template>
        <template v-else>{{ error }}</template>
      </div>
      <NuxtLink v-if="outOfDuels || limitReached" to="/pricing" class="btn-primary shrink-0 w-full sm:w-auto justify-center">
        <AppIcon name="crown" :size="16" /> Premium
      </NuxtLink>
    </div>

    <!-- Ochiq takliflar va navbati kelgan do'st bellashuvlari -->
    <section v-if="summary?.pending.length" class="pending-card mt-4">
      <div v-for="p in summary.pending" :key="p.duel_id" class="pending-row">
        <GlossIcon :icon="p.phase === 'ready' ? 'target' : 'user-plus'" :tone="p.phase === 'ready' ? 'orange' : 'sky'" :size="40" />
        <div class="flex-1 min-w-0">
          <div class="text-sm font-semibold truncate" style="color: var(--text-1);">
            <template v-if="p.phase === 'ready'">
              {{ i18n.t({ uz: `${displayName(p.opponent)} o'ynab bo'ldi — navbat sizda!`, kr: `${displayName(p.opponent)} ўйнаб бўлди — навбат сизда!` }) }}
            </template>
            <template v-else>{{ i18n.t({ uz: 'Do\'stingiz kutilmoqda', kr: 'Дўстингиз кутилмоқда' }) }}</template>
          </div>
          <div v-if="p.phase === 'waiting' && p.code" class="text-xs mt-0.5" style="color: var(--text-4);">
            {{ i18n.t({ uz: 'Taklif kodi', kr: 'Таклиф коди' }) }}: <span class="font-semibold tracking-wider">{{ p.code }}</span>
          </div>
        </div>
        <NuxtLink :to="`/bellashuv/${p.duel_id}`" class="btn-soft btn-sm shrink-0">
          {{ p.phase === 'ready' ? i18n.t({ uz: 'O\'ynash', kr: 'Ўйнаш' }) : i18n.t({ uz: 'Ochish', kr: 'Очиш' }) }}
        </NuxtLink>
      </div>
    </section>

    <!-- Qanday o'ynaladi -->
    <section class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mt-5 sm:mt-6">
      <div v-for="f in features" :key="f.icon" class="feat-card" :class="f.cls">
        <div class="flex items-start justify-between gap-3">
          <GlossIcon :icon="f.icon" :tone="f.tone" :size="50" />
          <button type="button" class="arrow-btn" :aria-label="f.label" :title="f.label" @click="f.action()">
            <AppIcon name="arrow-right" :size="16" />
          </button>
        </div>
        <h3 class="mt-4 text-lg font-bold" style="color: var(--text-1);">{{ f.title }}</h3>
        <p class="mt-1.5 text-[0.9375rem] leading-relaxed" style="color: var(--text-3);">{{ f.text }}</p>
      </div>
    </section>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mt-4 sm:mt-5">
      <!-- Reyting -->
      <section ref="boardRef" class="list-card scroll-mt-6">
        <div class="flex items-center gap-4">
          <GlossIcon icon="medal" tone="violet" :size="52" />
          <div class="flex-1 min-w-0">
            <h2 class="text-lg font-bold" style="color: var(--text-1);">{{ i18n.t({ uz: 'Bellashuv chempionlari', kr: 'Беллашув чемпионлари' }) }}</h2>
            <p v-if="!board?.top.length" class="mt-0.5 text-[0.9375rem]" style="color: var(--text-3);">
              {{ i18n.t({ uz: 'Hali hech kim kubok yig\'madi — birinchi bo\'ling!', kr: 'Ҳали ҳеч ким кубок йиғмади — биринчи бўлинг!' }) }}
            </p>
            <p v-else-if="board?.me.rank" class="mt-0.5 text-sm" style="color: var(--text-3);">
              {{ i18n.t({ uz: `Sizning o'rningiz: ${board.me.rank}`, kr: `Сизнинг ўрнингиз: ${board.me.rank}` }) }}
            </p>
          </div>
          <button v-if="!board?.top.length" type="button" class="arrow-btn" :aria-label="i18n.t({ uz: 'Raqib topish', kr: 'Рақиб топиш' })" @click="start('search')">
            <AppIcon name="arrow-right" :size="16" />
          </button>
        </div>

        <ol v-if="board?.top.length" class="mt-4 space-y-1">
          <li v-for="u in board.top" :key="u.id" class="flex items-center gap-3 rounded-xl px-2.5 py-2"
              :style="u.is_me ? { background: 'var(--primary-soft)' } : undefined">
            <span class="rank" :class="u.rank <= 3 ? `rank-${u.rank}` : ''">{{ u.rank }}</span>
            <span class="w-9 h-9 rounded-full grid place-items-center text-sm font-bold text-white overflow-hidden shrink-0" style="background: var(--grad-hero);">
              <img v-if="u.avatar" :src="u.avatar" alt="" class="w-full h-full object-cover">
              <template v-else>{{ initial(u.name) }}</template>
            </span>
            <span class="flex-1 min-w-0 truncate text-sm font-semibold" style="color: var(--text-1);">{{ u.name }}</span>
            <span class="inline-flex items-center gap-1 text-sm font-bold tabular-nums" style="color: var(--text-2);">
              <AppIcon name="trophy" :size="15" class="text-amber-500" /> {{ u.trophies }}
            </span>
          </li>
        </ol>
        <p v-if="board?.me.is_guest" class="mt-3 text-xs" style="color: var(--text-4);">
          {{ i18n.t({ uz: 'Reytingda ko\'rinish uchun ro\'yxatdan o\'ting.', kr: 'Рейтингда кўриниш учун рўйхатдан ўтинг.' }) }}
          <NuxtLink to="/register" class="underline font-medium" style="color: var(--primary-ink);">{{ i18n.t({ uz: 'Ro\'yxatdan o\'tish', kr: 'Рўйхатдан ўтиш' }) }}</NuxtLink>
        </p>
      </section>

      <!-- Oxirgi bellashuvlar -->
      <section class="list-card">
        <div class="flex items-center gap-4">
          <GlossIcon icon="shield" tone="blue" :size="52" />
          <div class="flex-1 min-w-0">
            <h2 class="text-lg font-bold" style="color: var(--text-1);">{{ i18n.t({ uz: 'Oxirgi bellashuvlar', kr: 'Охирги беллашувлар' }) }}</h2>
            <p v-if="!summary?.recent.length" class="mt-0.5 text-[0.9375rem]" style="color: var(--text-3);">
              {{ i18n.t({ uz: 'Hali bellashmadingiz. Birinchi raqibingizni toping!', kr: 'Ҳали беллашмадингиз. Биринчи рақибингизни топинг!' }) }}
            </p>
          </div>
          <button v-if="!summary?.recent.length" type="button" class="arrow-btn" :aria-label="i18n.t({ uz: 'Raqib topish', kr: 'Рақиб топиш' })" @click="start('search')">
            <AppIcon name="arrow-right" :size="16" />
          </button>
        </div>

        <ul v-if="summary?.recent.length" class="mt-4 space-y-1">
          <li v-for="r in summary.recent" :key="r.duel_id">
            <NuxtLink :to="`/bellashuv/${r.duel_id}`" class="flex items-center gap-3 rounded-xl px-2.5 py-2 hover-row">
              <GlossIcon :icon="resultMeta(r.result).icon" :tone="resultMeta(r.result).tone" :size="36" />
              <span class="flex-1 min-w-0">
                <span class="flex items-center gap-1.5 text-sm font-semibold truncate" style="color: var(--text-1);">
                  <img v-if="r.opponent?.is_bot" src="/images/duel/robot-head.webp" alt="" class="w-5 h-5 shrink-0">
                  <span class="truncate">{{ displayName(r.opponent) }}</span>
                  <span v-if="r.opponent?.is_bot" class="text-xs font-medium shrink-0" style="color: var(--text-4);">· {{ botLevelLabel(r.opponent.bot_level) }}</span>
                </span>
                <span class="block text-xs" style="color: var(--text-4);">{{ resultMeta(r.result).label }}</span>
              </span>
              <span class="text-sm font-bold tabular-nums" style="color: var(--text-1);">{{ r.my_correct }} : {{ r.opponent_correct }}</span>
              <span class="w-11 text-right text-xs font-semibold tabular-nums"
                    :style="{ color: r.trophies_delta > 0 ? 'var(--ok-ink)' : r.trophies_delta < 0 ? 'var(--danger-ink)' : 'var(--text-4)' }">
                {{ r.trophies_delta > 0 ? '+' : '' }}{{ r.trophies_delta }}
              </span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* ── Bosh karta ── */
.duel-hero {
  position: relative; overflow: hidden; isolation: isolate;
  padding: 1.75rem 1.5rem; border-radius: 1.75rem; color: #fff;
  background: linear-gradient(118deg, #2453e4 0%, #3360f2 38%, #4c5ff3 66%, #7a5cf4 100%);
  box-shadow: 0 24px 48px -24px rgba(36, 83, 228, 0.55);
}
@media (min-width: 640px) { .duel-hero { padding: 2.25rem 2.5rem; } }
.hero-glow {
  position: absolute; inset: -40% -10% auto auto; width: 70%; height: 140%; z-index: -1;
  background: radial-gradient(closest-side, rgba(255, 255, 255, 0.22), transparent 70%);
}
.hero-shape {
  position: absolute; z-index: -1; border-radius: 2rem;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.02));
}
.hero-shape.s1 { width: 22rem; height: 22rem; right: 18%; top: -9rem; transform: rotate(28deg); }
.hero-shape.s2 { width: 14rem; height: 14rem; right: 30%; bottom: -8rem; transform: rotate(-18deg); opacity: 0.7; }

.hero-grid { display: grid; gap: 1.5rem; align-items: center; }
/* Kubok rasmi faqat keng ekranda alohida ustun oladi: o'rtacha kenglikda u
   matn ustuniga siqilib, tugmalarning ustiga tushib qolardi. */
@media (min-width: 768px) { .hero-grid { grid-template-columns: minmax(0, 1fr) 17rem; } }
@media (min-width: 1400px) { .hero-grid { grid-template-columns: minmax(0, 1fr) 13rem 17rem; } }
@media (min-width: 1536px) { .hero-grid { grid-template-columns: minmax(0, 1fr) 17rem 19rem; } }

/* main.css barcha h1/h2 ga --text-1 (to'q) beradi — ko'k fonda oq bo'lishi shart */
.duel-hero h1 { color: #fff; }
.hero-pill {
  display: inline-flex; align-items: center; gap: 0.375rem;
  padding: 0.3rem 0.75rem; border-radius: 9999px;
  font-size: 0.8125rem; font-weight: 600;
  background: rgba(255, 255, 255, 0.18); border: 1px solid rgba(255, 255, 255, 0.22);
}
.hero-hint {
  display: flex; align-items: flex-start; gap: 0.5rem; margin-top: 1.25rem;
  font-size: 0.8125rem; line-height: 1.4; opacity: 0.88;
}

.hero-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.55rem;
  height: 3.25rem; padding: 0 1.5rem; border-radius: 0.95rem;
  font-weight: 700; font-size: 1rem; white-space: nowrap;
  background: rgba(255, 255, 255, 0.16); color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.24);
  transition: transform 0.12s, background 0.15s, box-shadow 0.15s;
}
.hero-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.24); }
.hero-btn:active:not(:disabled) { transform: scale(0.98); }
.hero-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.hero-btn-main { background: #fff; color: #2453e4; border-color: #fff; box-shadow: 0 10px 24px -12px rgba(9, 20, 70, 0.6); }
.hero-btn-main:hover:not(:disabled) { background: #f2f5ff; }

.hero-art {
  display: none; width: 100%; height: auto; margin: -1.5rem 0 -2rem;
  filter: drop-shadow(0 18px 24px rgba(10, 20, 80, 0.35));
  pointer-events: none; user-select: none;
}
@media (min-width: 1400px) { .hero-art { display: block; } }

.hero-stats {
  padding: 1.5rem 1.25rem 1.25rem; border-radius: 1.25rem;
  background: rgba(255, 255, 255, 0.13); border: 1px solid rgba(255, 255, 255, 0.2);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
}
.stats-foot {
  display: flex; align-items: center; justify-content: center; gap: 0.4rem;
  margin-top: 1.1rem; padding: 0.45rem 0.75rem; border-radius: 0.75rem;
  font-size: 0.75rem; font-weight: 500; background: rgba(255, 255, 255, 0.14);
}

/* ── Xabar ── */
.notice {
  display: flex; align-items: center; gap: 0.875rem; flex-wrap: wrap;
  padding: 1rem 1.25rem; border-radius: 1.25rem;
  background: var(--surface); border: 1px solid var(--border-soft); box-shadow: var(--shadow-card);
}

/* ── Kartalar ── */
.feat-card, .list-card {
  position: relative; padding: 1.4rem 1.5rem; border-radius: 1.4rem;
  background: var(--surface); border: 1px solid var(--border-soft);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 12px 28px -18px rgba(15, 23, 42, 0.16);
}
.feat-blue   { background: linear-gradient(160deg, color-mix(in srgb, #4f86ff 7%, var(--surface)) 0%, var(--surface) 70%); }
.feat-orange { background: linear-gradient(160deg, color-mix(in srgb, #ffa23d 10%, var(--surface)) 0%, var(--surface) 70%); }
.feat-green  { background: linear-gradient(160deg, color-mix(in srgb, #2fd08f 9%, var(--surface)) 0%, var(--surface) 70%); }
.list-card { background: linear-gradient(160deg, color-mix(in srgb, #9b74ff 5%, var(--surface)) 0%, var(--surface) 60%); }
.list-card + .list-card { background: linear-gradient(160deg, color-mix(in srgb, #4f86ff 5%, var(--surface)) 0%, var(--surface) 60%); }

.arrow-btn {
  flex-shrink: 0; display: grid; place-items: center;
  width: 2.25rem; height: 2.25rem; border-radius: 9999px;
  background: var(--surface); color: var(--primary-ink);
  border: 1px solid var(--border-soft); box-shadow: var(--shadow-soft);
  transition: transform 0.15s, background 0.15s;
}
.arrow-btn:hover { background: var(--primary-soft); transform: translateX(2px); }

.rank {
  width: 1.75rem; height: 1.75rem; border-radius: 9999px; flex-shrink: 0;
  display: grid; place-items: center; font-size: 0.75rem; font-weight: 800;
  background: var(--surface-inset); color: var(--text-3);
}
.rank-1 { background: linear-gradient(135deg, #ffe08a, #f5a623); color: #7a4a00; }
.rank-2 { background: linear-gradient(135deg, #eef1f6, #b9c2d3); color: #3f4a5f; }
.rank-3 { background: linear-gradient(135deg, #ffd0a8, #d98a4e); color: #6b3410; }
.hover-row:hover { background: var(--surface-hover); }
.pending-card {
  padding: 0.5rem; border-radius: 1.25rem;
  background: var(--surface); border: 1px solid var(--border-soft); box-shadow: var(--shadow-card);
}
.pending-row { display: flex; align-items: center; gap: 0.875rem; padding: 0.625rem 0.75rem; border-radius: 0.875rem; }
.pending-row + .pending-row { border-top: 1px solid var(--divider); border-radius: 0; }
</style>
