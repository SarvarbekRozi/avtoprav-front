<script setup lang="ts">
/** Bitta o'quvchi: tayyorligi, mavzulari, oxirgi testlari va u bilan amallar. */
import type { SchoolSeats, SchoolStudentRow, StudentCredentials } from '~/utils/school'

const auth = useAuthStore()
const i18n = useI18n()
const route = useRoute()
const id = computed(() => String(route.params.id))

interface Detail {
  student: SchoolStudentRow
  topics: { topic_id: number, name: string, total: number, answered: number, mastered: number, mastery: number }[]
  attempts: {
    id: number, mode: string, ticket: number | string | null, topic: string | null
    correct: number, total: number, is_passed: boolean | null, time_spent_sec: number, finished_at: string
  }[]
}

const detail = ref<Detail | null>(null)
const seats = ref<SchoolSeats | null>(null)
const schoolName = ref('')
const state = ref<'loading' | 'ready' | 'missing' | 'error'>('loading')

useHead({ title: () => detail.value?.student.full_name ?? i18n.t({ uz: 'O\'quvchi', kr: 'Ўқувчи' }) })

async function load() {
  if (!auth.user || auth.user.is_guest) return navigateTo(`/login?redirect=/avtomaktab/${id.value}`)
  try {
    const [d, s] = await Promise.all([
      apiFetch<Detail>(`/school/students/${id.value}`),
      apiFetch<{ school: { name: string }, seats: SchoolSeats }>('/school'),
    ])
    detail.value = d
    seats.value = s.seats
    schoolName.value = s.school.name
    state.value = 'ready'
  }
  catch (e: any) {
    const status = e?.statusCode ?? e?.response?.status
    state.value = status === 404 || status === 403 ? 'missing' : 'error'
  }
}
onMounted(load)
// Mavzu nomlari serverdagi tilda keladi, shuning uchun til SAQLANGACH qayta so'raymiz.
watch(() => auth.user?.locale, (now, old) => { if (now && old) load() })

const MODES: Record<string, { uz: string, kr: string }> = {
  exam: { uz: 'Imtihon', kr: 'Имтиҳон' },
  topic: { uz: 'Mavzu', kr: 'Мавзу' },
  ticket: { uz: 'Bilet', kr: 'Билет' },
  random: { uz: 'Tasodifiy', kr: 'Тасодифий' },
  mistakes: { uz: 'Xatolar ustida', kr: 'Хатолар устида' },
  marathon: { uz: 'Marafon', kr: 'Марафон' },
  memorize: { uz: 'Yodlash', kr: 'Ёдлаш' },
  daily: { uz: 'Kunlik test', kr: 'Кунлик тест' },
  blitz: { uz: 'Blits', kr: 'Блиц' },
}
function attemptTitle(a: Detail['attempts'][number]): string {
  if (a.mode === 'ticket' && a.ticket) return i18n.t({ uz: `${a.ticket}-bilet`, kr: `${a.ticket}-билет` })
  if (a.mode === 'topic' && a.topic) return a.topic
  return i18n.t(MODES[a.mode] ?? a.mode)
}

const daysLeft = computed(() => {
  const d = daysAgo(detail.value?.student.premium_until)
  return d === null ? 0 : Math.max(0, -d)
})

// ─── Amallar ───
type Action = 'extend' | 'password' | 'edit' | 'remove'
const action = ref<Action | null>(null)
const busy = ref(false)
const error = ref('')
const form = reactive({ full_name: '', group: '' })
const credentials = ref<StudentCredentials[]>([])

function open(a: Action) {
  error.value = ''
  form.full_name = detail.value?.student.full_name ?? ''
  form.group = detail.value?.student.group ?? ''
  action.value = a
}

const titles = computed<Record<Action, string>>(() => ({
  extend: i18n.t({ uz: 'Premiumni uzaytirish', kr: 'Премиумни узайтириш' }),
  password: i18n.t({ uz: 'Yangi parol berish', kr: 'Янги пароль бериш' }),
  edit: i18n.t({ uz: 'Ism va guruh', kr: 'Исм ва гуруҳ' }),
  remove: i18n.t({ uz: 'Ro\'yxatdan chiqarish', kr: 'Рўйхатдан чиқариш' }),
}))

async function run() {
  if (busy.value || !action.value || !detail.value) return
  busy.value = true
  error.value = ''
  const url = `/school/students/${id.value}`
  const s = detail.value.student
  try {
    if (action.value === 'extend') {
      await apiFetch(`${url}/extend`, { method: 'POST' })
      await load()
    }
    else if (action.value === 'edit') {
      await apiFetch(url, { method: 'PATCH', body: { full_name: form.full_name, group: form.group.trim() || null } })
      await load()
    }
    else if (action.value === 'password') {
      const res = await apiFetch<{ login: string, password: string }>(`${url}/password`, { method: 'POST' })
      credentials.value = [{ id: s.id, full_name: s.full_name, group: s.group, ...res }]
    }
    else {
      await apiFetch(url, { method: 'DELETE' })
      action.value = null
      await navigateTo('/avtomaktab')
      return
    }
    action.value = null
  }
  catch (e) {
    error.value = apiErrorMessage(e, i18n.t({ uz: 'Bajarilmadi. Qayta urining.', kr: 'Бажарилмади. Қайта уриниб кўринг.' }))
  }
  finally { busy.value = false }
}
</script>

<template>
  <div class="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pt-16 md:pt-8 pb-16">
    <NuxtLink to="/avtomaktab" class="back"><AppIcon name="arrow-left" :size="16" />{{ i18n.t({ uz: 'O\'quvchilar', kr: 'Ўқувчилар' }) }}</NuxtLink>

    <div v-if="state === 'loading'" class="grid gap-4 mt-4" aria-busy="true"><div v-for="n in 3" :key="n" class="card h-32 animate-pulse" /></div>
    <div v-else-if="state !== 'ready' || !detail" class="card p-8 mt-4 text-center">
      <p style="color: var(--text-2)">
        {{ state === 'missing'
          ? i18n.t({ uz: 'Bu o\'quvchi ro\'yxatingizda yo\'q.', kr: 'Бу ўқувчи рўйхатингизда йўқ.' })
          : i18n.t({ uz: 'Ma\'lumotlar yuklanmadi.', kr: 'Маълумотлар юкланмади.' }) }}
      </p>
      <button v-if="state === 'error'" type="button" class="btn-brand mt-4" @click="load">{{ i18n.t({ uz: 'Qayta urinish', kr: 'Қайта уриниш' }) }}</button>
    </div>

    <template v-else>
      <header class="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <h1 class="name">{{ detail.student.full_name }}</h1>
          <p class="mt-1 text-sm" style="color: var(--text-3)">
            {{ i18n.t({ uz: 'Login', kr: 'Логин' }) }}: <span class="font-mono" style="color: var(--text-1)">{{ detail.student.login }}</span>
            <template v-if="detail.student.group"> · {{ detail.student.group }}</template>
          </p>
          <p class="mt-1 text-sm" :style="{ color: detail.student.is_active ? 'var(--text-3)' : 'var(--danger-ink)' }">
            {{ detail.student.is_active
              ? i18n.t({ uz: `Premium ${shortDate(detail.student.premium_until)} gacha (${daysLeft} kun)`, kr: `Премиум ${shortDate(detail.student.premium_until)} гача (${daysLeft} кун)` })
              : i18n.t({ uz: 'Premium tugagan', kr: 'Премиум тугаган' }) }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-brand" @click="open('extend')">{{ i18n.t({ uz: 'Uzaytirish', kr: 'Узайтириш' }) }}</button>
          <button type="button" class="btn-outline h-11" @click="open('password')">{{ i18n.t({ uz: 'Yangi parol', kr: 'Янги пароль' }) }}</button>
          <button type="button" class="btn-outline h-11" @click="open('edit')">{{ i18n.t({ uz: 'Tahrirlash', kr: 'Таҳрирлаш' }) }}</button>
          <button type="button" class="btn-ghost h-11" style="color: var(--danger-ink)" @click="open('remove')">{{ i18n.t({ uz: 'Chiqarish', kr: 'Чиқариш' }) }}</button>
        </div>
      </header>

      <dl class="tiles">
        <div class="card tile"><dt>{{ i18n.t({ uz: 'Tayyorlik', kr: 'Тайёрлик' }) }}</dt><dd>{{ detail.student.readiness }}%</dd></div>
        <div class="card tile"><dt>{{ i18n.t({ uz: 'Sinov imtihoni: o\'tgan / topshirgan', kr: 'Синов имтиҳони: ўтган / топширган' }) }}</dt><dd>{{ detail.student.exams_passed }}<small>/ {{ detail.student.exams }}</small></dd></div>
        <div class="card tile"><dt>{{ i18n.t({ uz: 'Yechgan testlari', kr: 'Ечган тестлари' }) }}</dt><dd>{{ detail.student.tests }}</dd></div>
        <div class="card tile"><dt>{{ i18n.t({ uz: 'To\'g\'ri javoblar', kr: 'Тўғри жавоблар' }) }}</dt><dd>{{ detail.student.accuracy === null ? '—' : `${detail.student.accuracy}%` }}</dd></div>
      </dl>

      <div class="cols">
        <section class="card p-5">
          <h2 class="h2">{{ i18n.t({ uz: 'Mavzular bo\'yicha', kr: 'Мавзулар бўйича' }) }}</h2>
          <p v-if="!detail.topics.length" class="none">{{ i18n.t({ uz: 'Hali test yechmagan.', kr: 'Ҳали тест ечмаган.' }) }}</p>
          <ul v-else class="mt-4 grid gap-3.5">
            <li v-for="t in detail.topics" :key="t.topic_id">
              <div class="flex items-baseline justify-between gap-4 text-sm" style="color: var(--text-1)">
                <span class="min-w-0">{{ t.name }}</span><b class="font-semibold tabular-nums">{{ t.mastery }}%</b>
              </div>
              <div class="track mt-1.5"><i :style="{ width: `${t.mastery}%` }" /></div>
            </li>
          </ul>
        </section>

        <section class="card p-5">
          <h2 class="h2">{{ i18n.t({ uz: 'Oxirgi testlar', kr: 'Охирги тестлар' }) }}</h2>
          <p v-if="!detail.attempts.length" class="none">{{ i18n.t({ uz: 'Hali test yechmagan.', kr: 'Ҳали тест ечмаган.' }) }}</p>
          <ul v-else class="mt-2">
            <li v-for="a in detail.attempts" :key="a.id" class="att">
              <span class="min-w-0">
                <span class="block font-medium" style="color: var(--text-1)">{{ attemptTitle(a) }}</span>
                <span class="text-xs" style="color: var(--text-3)">{{ shortDate(a.finished_at) }}</span>
              </span>
              <span class="text-right shrink-0">
                <span class="block font-semibold tabular-nums" style="color: var(--text-1)">{{ a.correct }} / {{ a.total }}</span>
                <span v-if="a.mode === 'exam'" class="text-xs font-semibold" :style="{ color: a.is_passed ? 'var(--ok-ink)' : 'var(--danger-ink)' }">
                  {{ a.is_passed ? i18n.t({ uz: 'O\'tdi', kr: 'Ўтди' }) : i18n.t({ uz: 'O\'tmadi', kr: 'Ўтмади' }) }}
                </span>
              </span>
            </li>
          </ul>
        </section>
      </div>

      <AppModal :open="action !== null" :busy="busy" :title="action ? titles[action] : ''" @close="action = null">
        <form @submit.prevent="run">
          <p v-if="action === 'extend'" class="msg">
            {{ seats?.left
              ? i18n.t({ uz: `Bitta bo'sh joy ishlatiladi (hozir ${seats.left} ta). Kunlar qolgan muddat ustiga qo'shiladi.`, kr: `Битта бўш жой ишлатилади (ҳозир ${seats.left} та). Кунлар қолган муддат устига қўшилади.` })
              : i18n.t({ uz: 'Bo\'sh joy yo\'q. Uzaytirish uchun avval joy sotib oling.', kr: 'Бўш жой йўқ. Узайтириш учун аввал жой сотиб олинг.' }) }}
          </p>
          <p v-else-if="action === 'password'" class="msg">
            {{ i18n.t({ uz: 'Eski parol ishlamay qoladi va o\'quvchi barcha qurilmalarda qaytadan kiradi.', kr: 'Эски пароль ишламай қолади ва ўқувчи барча қурилмаларда қайтадан киради.' }) }}
          </p>
          <p v-else-if="action === 'remove'" class="msg">
            {{ detail.student.tests || detail.student.last_active_at
              ? i18n.t({ uz: 'O\'quvchi ro\'yxatdan chiqadi va natijalari sizga ko\'rinmaydi. Joy qaytmaydi, Premiumi esa muddati tugaguncha qoladi.', kr: 'Ўқувчи рўйхатдан чиқади ва натижалари сизга кўринмайди. Жой қайтмайди, Премиуми эса муддати тугагунча қолади.' })
              : i18n.t({ uz: 'O\'quvchi hisobiga hali kirmagan bo\'lsa, hisob o\'chadi va joy qaytadi. Kirgan bo\'lsa, joy qaytmaydi va Premiumi muddati tugaguncha qoladi.', kr: 'Ўқувчи ҳисобига ҳали кирмаган бўлса, ҳисоб ўчади ва жой қайтади. Кирган бўлса, жой қайтмайди ва Премиуми муддати тугагунча қолади.' }) }}
          </p>
          <div v-else class="grid gap-4">
            <div><label class="label" for="st-name">{{ i18n.t({ uz: 'Ism-familiya', kr: 'Исм-фамилия' }) }}</label><input id="st-name" v-model="form.full_name" class="input" required minlength="2" maxlength="60"></div>
            <div><label class="label" for="st-group">{{ i18n.t({ uz: 'Guruh', kr: 'Гуруҳ' }) }}</label><input id="st-group" v-model="form.group" class="input" maxlength="60"></div>
          </div>

          <p v-if="error" class="err mt-3" role="alert">{{ error }}</p>

          <div class="mt-5 flex gap-2">
            <button type="button" class="btn-outline h-11 flex-1" :disabled="busy" @click="action = null">{{ i18n.t({ uz: 'Bekor qilish', kr: 'Бекор қилиш' }) }}</button>
            <NuxtLink v-if="action === 'extend' && !seats?.left" to="/avtomaktab?tab=seats" class="btn-brand flex-1">{{ i18n.t({ uz: 'Joy sotib olish', kr: 'Жой сотиб олиш' }) }}</NuxtLink>
            <button v-else type="submit" class="flex-1 h-11" :class="action === 'remove' ? 'btn-danger' : 'btn-brand'" :disabled="busy">
              {{ action === 'remove' ? i18n.t({ uz: 'Chiqarish', kr: 'Чиқариш' })
                : action === 'extend' ? i18n.t({ uz: 'Uzaytirish', kr: 'Узайтириш' })
                  : action === 'password' ? i18n.t({ uz: 'Yangi parol olish', kr: 'Янги пароль олиш' })
                    : i18n.t({ uz: 'Saqlash', kr: 'Сақлаш' }) }}
            </button>
          </div>
        </form>
      </AppModal>
      <SchoolCredentials :items="credentials" :school-name="schoolName" @close="credentials = []" />
    </template>
  </div>
</template>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.5rem; font-size: 0.875rem; font-weight: 500; color: var(--text-3); }
.back:hover { color: var(--text-1); }
.name { font-size: 1.625rem; font-weight: 700; letter-spacing: -0.025em; line-height: 1.2; color: var(--text-1); overflow-wrap: anywhere; }
.tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; margin-top: 1.5rem; }
@media (min-width: 900px) { .tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; } }
.tile { display: flex; flex-direction: column; justify-content: space-between; gap: 0.5rem; padding: 1rem 1.15rem; }
.tile dt { font-size: 0.8125rem; line-height: 1.35; color: var(--text-3); }
.tile dd { font-size: 1.625rem; font-weight: 700; letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; color: var(--text-1); }
.tile small { margin-left: 0.3rem; font-size: 0.875rem; font-weight: 500; letter-spacing: 0; color: var(--text-3); }
.cols { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; margin-top: 1rem; align-items: start; }
@media (min-width: 900px) { .cols { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.h2 { font-size: 1rem; font-weight: 600; color: var(--text-1); }
.none { margin-top: 0.75rem; font-size: 0.875rem; color: var(--text-3); }
.att { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.7rem 0; border-top: 1px solid var(--divider); font-size: 0.875rem; }
.att:first-child { border-top: 0; }
.msg { font-size: 0.9375rem; line-height: 1.55; color: var(--text-2); }
</style>
