<script setup lang="ts">
import type { DuelPlayerView, DuelState } from '~/composables/useDuel'

// Do'st yuborgan havola: avtoprav.uz/d/K7X2QP. Kirmagan odamga mehmon hisobi
// avtomatik ochiladi (auth middleware) — ro'yxatdan o'tmasdan o'ynay oladi.
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const i18n = useI18n()
const { errorText, onSession, displayName } = useDuel()

useHead({
  title: () => i18n.t({ uz: 'Bellashuvga taklif', kr: 'Беллашувга таклиф' }),
  meta: [
    { property: 'og:title', content: 'Avtoprav — Bellashuvga taklif' },
    { property: 'og:description', content: '10 ta YHQ savoli, har biriga 20 soniya. Kim ko\'p topadi?' },
  ],
})

interface Preview {
  code: string
  status: string
  open: boolean
  is_participant: boolean
  duel_id: number
  host: Pick<DuelPlayerView, 'name' | 'avatar' | 'trophies' | 'is_bot' | 'is_guest'> | null
  question_count: number
  seconds_per_question: number
}

const code = computed(() => String(route.params.code || '').toUpperCase())
const preview = ref<Preview | null>(null)
const loading = ref(true)
const joining = ref(false)
const error = ref('')
const errorCode = ref('')
const openDuelId = ref<number | null>(null)

onMounted(() => onSession(async () => {
  try {
    const p = await apiFetch<Preview>(`/duels/invite/${encodeURIComponent(code.value)}`)
    if (p.is_participant) return navigateTo(`/bellashuv/${p.duel_id}`, { replace: true })
    preview.value = p
  }
  catch (e: any) {
    errorCode.value = e?.data?.code || 'invite_not_found'
    error.value = errorText(e, { uz: 'Taklif topilmadi.', kr: 'Таклиф топилмади.' })
  }
  finally {
    loading.value = false
  }
}))

async function join() {
  joining.value = true
  error.value = ''
  try {
    const s = await apiFetch<DuelState>(`/duels/invite/${encodeURIComponent(code.value)}/join`, { method: 'POST' })
    await navigateTo(`/bellashuv/${s.id}`, { replace: true })
  }
  catch (e: any) {
    errorCode.value = e?.data?.code || ''
    openDuelId.value = e?.data?.duel_id ?? null
    // Taklif shu orada yopilgan — "Qabul qilish" tugmasi qolmasin
    if (errorCode.value === 'invite_closed' && preview.value) preview.value.open = false
    error.value = errorText(e, { uz: 'Qo\'shilib bo\'lmadi. Qayta urining.', kr: 'Қўшилиб бўлмади. Қайта урининг.' })
  }
  finally {
    joining.value = false
  }
}

/** Mehmon chaqirgan bo'lsa ismi yo'q — "Do'stingiz" deymiz ("Mehmon sizni chaqiryapti" g'alati). */
const hostName = computed(() => preview.value?.host?.is_guest
  ? i18n.t({ uz: 'Do\'stingiz', kr: 'Дўстингиз' })
  : displayName(preview.value?.host))

function initial(name: string) {
  return (name || '?').trim().charAt(0).toUpperCase()
}
</script>

<template>
  <div class="max-w-md mx-auto px-4 py-12 sm:py-20">
    <div v-if="loading" class="card p-8 space-y-3">
      <div class="h-16 w-16 mx-auto rounded-full animate-pulse" style="background: var(--surface-inset);"></div>
      <div class="h-5 w-2/3 mx-auto rounded animate-pulse" style="background: var(--surface-inset);"></div>
    </div>

    <div v-else-if="preview && preview.open" class="card p-6 sm:p-8 text-center">
      <div class="relative w-24 h-24 mx-auto">
        <div class="w-24 h-24 rounded-full grid place-items-center text-3xl font-bold text-white overflow-hidden" style="background: var(--grad-hero);">
          <img v-if="preview.host?.avatar" :src="preview.host.avatar" alt="" class="w-full h-full object-cover">
          <template v-else>{{ initial(preview.host?.name ?? '?') }}</template>
        </div>
        <span class="absolute -right-1 -bottom-1"><GlossIcon icon="swords" tone="orange" :size="38" /></span>
      </div>
      <h1 class="mt-4 text-xl sm:text-2xl font-bold" style="color: var(--text-1);">
        {{ i18n.t({ uz: `${hostName} sizni bellashuvga chaqiryapti!`, kr: `${hostName} сизни беллашувга чақиряпти!` }) }}
      </h1>
      <p class="mt-2 text-sm" style="color: var(--text-3);">
        {{ i18n.t({
          uz: `Ikkalangizga bir xil ${preview.question_count} ta YHQ savoli, har biriga ${preview.seconds_per_question} soniya. Kim ko'p topsa — o'sha yutadi.`,
          kr: `Иккалангизга бир хил ${preview.question_count} та ЙҲҚ саволи, ҳар бирига ${preview.seconds_per_question} сония. Ким кўп топса — ўша ютади.`,
        }) }}
      </p>
      <p v-if="preview.host?.trophies" class="mt-2 inline-flex items-center gap-1.5 text-sm font-medium" style="color: var(--text-2);">
        <img src="/images/duel/trophy.webp" alt="" class="w-5 h-auto"> {{ preview.host.trophies }} {{ i18n.t({ uz: 'kubok', kr: 'кубок' }) }}
      </p>

      <button type="button" class="btn-primary btn-lg w-full mt-6" :disabled="joining" @click="join">
        <AppIcon v-if="!joining" name="swords" :size="18" />
        {{ joining ? i18n.t({ uz: 'Qo\'shilmoqda…', kr: 'Қўшилмоқда…' }) : i18n.t({ uz: 'Qabul qilish', kr: 'Қабул қилиш' }) }}
      </button>

      <div v-if="error" class="mt-4 text-sm" style="color: var(--danger-ink);">
        {{ error }}
        <NuxtLink v-if="errorCode === 'duel_open' && openDuelId" :to="`/bellashuv/${openDuelId}`" class="block mt-2 underline font-medium">
          {{ i18n.t({ uz: 'Boshlangan bellashuvga o\'tish', kr: 'Бошланган беллашувга ўтиш' }) }}
        </NuxtLink>
        <NuxtLink v-else-if="errorCode === 'duel_limit_reached'" to="/pricing" class="block mt-2 underline font-medium">Premium</NuxtLink>
      </div>
    </div>

    <div v-else class="card p-6 sm:p-8 text-center">
      <div class="flex justify-center"><GlossIcon icon="hourglass" tone="slate" :size="64" /></div>
      <h1 class="mt-3 text-lg font-bold" style="color: var(--text-1);">
        {{ preview
          ? i18n.t({ uz: 'Bu taklif endi amal qilmaydi', kr: 'Бу таклиф энди амал қилмайди' })
          : (error || i18n.t({ uz: 'Taklif topilmadi', kr: 'Таклиф топилмади' })) }}
      </h1>
      <p class="mt-2 text-sm" style="color: var(--text-3);">
        {{ i18n.t({ uz: 'Lekin hoziroq boshqa raqib bilan bellashishingiz mumkin.', kr: 'Лекин ҳозироқ бошқа рақиб билан беллашишингиз мумкин.' }) }}
      </p>
      <NuxtLink to="/bellashuv" class="btn-primary btn-lg w-full mt-6"><AppIcon name="swords" :size="18" /> {{ i18n.t({ uz: 'Raqib topish', kr: 'Рақиб топиш' }) }}</NuxtLink>
    </div>
  </div>
</template>
