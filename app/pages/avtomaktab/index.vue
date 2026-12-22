<script setup lang="ts">
/**
 * Avtomaktablar uchun: kabineti yo'q odamga — tariflar va kabinet ochish,
 * maktab egasiga — o'quvchilar, statistika va joylar.
 *
 * Auth middleware YO'Q: narxlar ro'yxatdan o'tmasdan ham ko'rinishi kerak.
 */
import type { SchoolCabinet, SchoolStudentRow, StudentCredentials } from '~/utils/school'

const auth = useAuthStore()
const i18n = useI18n()
const route = useRoute()

useHead({ title: () => i18n.t({ uz: 'Avtomaktablar uchun', kr: 'Автомактаблар учун' }) })

const registered = computed(() => !!auth.user && !auth.user.is_guest)

// ─── Kabinet ma'lumotlari ───
const cabinet = ref<SchoolCabinet | null>(null)
const students = ref<SchoolStudentRow[]>([])
const loading = ref(true)
const loadError = ref(false)

async function loadCabinet() {
  const res = await apiFetch<SchoolCabinet | { school: null }>('/school')
  cabinet.value = res.school ? res as SchoolCabinet : null
}
async function loadStudents() {
  students.value = (await apiFetch<{ data: SchoolStudentRow[] }>('/school/students')).data
}
async function load() {
  loadError.value = false
  // Ro'yxatdan o'tmaganga kabinet emas, reklama sahifasi kerak.
  if (!registered.value) {
    await navigateTo('/avtomaktablar', { replace: true })
    return
  }
  loading.value = true
  try {
    await loadCabinet()
    if (cabinet.value) await loadStudents()
  }
  catch { loadError.value = true }
  finally { loading.value = false }
}

type Tab = 'students' | 'topics' | 'seats'
const tab = ref<Tab>(route.query.tab === 'seats' ? 'seats' : 'students')
const tabs = computed(() => [
  { id: 'students' as const, label: i18n.t({ uz: 'O\'quvchilar', kr: 'Ўқувчилар' }) },
  { id: 'topics' as const, label: i18n.t({ uz: 'Zaif mavzular', kr: 'Заиф мавзулар' }) },
  { id: 'seats' as const, label: i18n.t({ uz: 'Tarif va joylar', kr: 'Тариф ва жойлар' }) },
])
const group = ref('')
const groups = computed(() => [...new Set(students.value.map(s => s.group).filter((g): g is string => !!g))].sort())

// ─── Kabinet ochish / tahrirlash ───
const form = reactive({ name: '', phone: '' })
const formError = ref('')
const saving = ref(false)
const editing = ref(false)
const setupEl = ref<HTMLElement | null>(null)

function startEdit() {
  form.name = cabinet.value?.school.name ?? ''
  form.phone = formatUzPhone(cabinet.value?.school.phone ?? '')
  formError.value = ''
  editing.value = true
}

async function saveSchool() {
  if (saving.value) return
  const phone = form.phone.trim() ? toUzPhone(form.phone) : null
  if (form.phone.trim() && !phone) {
    formError.value = i18n.t({ uz: 'Telefon raqamini to\'liq yozing.', kr: 'Телефон рақамини тўлиқ ёзинг.' })
    return
  }
  saving.value = true
  formError.value = ''
  try {
    const isNew = !cabinet.value
    cabinet.value = await apiFetch<SchoolCabinet>('/school', { method: isNew ? 'POST' : 'PATCH', body: { name: form.name, phone } })
    editing.value = false
    if (isNew) {
      tab.value = 'seats'
      await auth.fetchMe() // menyuda "Avtomaktabim" paydo bo'lsin
    }
  }
  catch (e) {
    formError.value = apiErrorMessage(e, i18n.t({ uz: 'Saqlanmadi. Qayta urining.', kr: 'Сақланмади. Қайта уриниб кўринг.' }))
  }
  finally { saving.value = false }
}

/** Kabineti yo'q odam tarif tanladi: avval ro'yxatdan o'tadi yoki kabinet ochadi. */
function onChoose() {
  if (!registered.value) return navigateTo('/register?as=school&redirect=/avtomaktab')
  setupEl.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  setupEl.value?.querySelector('input')?.focus({ preventScroll: true })
}

// ─── O'quvchi qo'shish ───
const adding = ref(false)
const credentials = ref<StudentCredentials[]>([])

async function onAdded(items: StudentCredentials[]) {
  credentials.value = items
  payState.value = null
  tab.value = 'students'
  try { await Promise.all([loadCabinet(), loadStudents()]) }
  catch { loadError.value = true }
}
function openAdd() {
  if (cabinet.value?.seats.left) adding.value = true
  else tab.value = 'seats'
}
function toSeats() {
  adding.value = false
  tab.value = 'seats'
}

// ─── To'lov ───
const payState = ref<'checking' | 'ok' | 'waiting' | null>(null)

/** Payme'dan qaytish: `?order=<id>`. To'lov bir necha soniyada tasdiqlanadi. */
async function checkOrder(orderId: string) {
  payState.value = 'checking'
  for (let i = 0; i < 12; i++) {
    try {
      const s = await apiFetch<{ is_paid: boolean }>(`/me/orders/${orderId}`)
      if (s.is_paid) {
        await loadCabinet()
        payState.value = 'ok'
        return
      }
    }
    catch { /* qayta urinamiz */ }
    await new Promise(r => setTimeout(r, 1500))
  }
  payState.value = 'waiting'
}

async function onPaid() {
  await loadCabinet().catch(() => {})
  payState.value = 'ok'
}

// Karta to'lovini admin istalgan paytda tasdiqlaydi — kutayotganda yengil so'rab turamiz.
let timer: ReturnType<typeof setInterval> | null = null
onMounted(async () => {
  timer = setInterval(async () => {
    if (!cabinet.value?.pending_order || document.hidden) return
    const before = cabinet.value.seats.total
    await loadCabinet().catch(() => {})
    if (cabinet.value && cabinet.value.seats.total > before) payState.value = 'ok'
  }, 15_000)
  await load()
  const orderId = route.query.order
  if (typeof orderId === 'string' && /^\d+$/.test(orderId) && cabinet.value) {
    tab.value = 'seats'
    await checkOrder(orderId)
  }
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })

const benefits = computed(() => [
  { icon: 'users', title: i18n.t({ uz: 'O\'quvchini o\'zingiz qo\'shasiz', kr: 'Ўқувчини ўзингиз қўшасиз' }), text: i18n.t({ uz: 'Ismlar ro\'yxatini qo\'yasiz — sayt har biriga login va parol beradi.', kr: 'Исмлар рўйхатини қўясиз — сайт ҳар бирига логин ва пароль беради.' }) },
  { icon: 'stat', title: i18n.t({ uz: 'Kim tayyor, kim yo\'q — ko\'rinib turadi', kr: 'Ким тайёр, ким йўқ — кўриниб туради' }), text: i18n.t({ uz: 'Har bir o\'quvchining tayyorligi, imtihon natijalari va oxirgi mashq kuni.', kr: 'Ҳар бир ўқувчининг тайёрлиги, имтиҳон натижалари ва охирги машқ куни.' }) },
  { icon: 'target', title: i18n.t({ uz: 'Darsda nimani takrorlashni bilasiz', kr: 'Дарсда нимани такрорлашни биласиз' }), text: i18n.t({ uz: 'Guruh eng ko\'p xato qilayotgan mavzular ro\'yxati.', kr: 'Гуруҳ энг кўп хато қилаётган мавзулар рўйхати.' }) },
])
</script>

<template>
  <div class="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-8 xl:px-10 pt-16 md:pt-8 pb-16">
    <div v-if="loading" class="grid gap-4" aria-busy="true">
      <div v-for="n in 3" :key="n" class="card h-28 animate-pulse" />
    </div>

    <div v-else-if="loadError && !cabinet" class="card p-8 text-center">
      <p style="color: var(--text-2)">{{ i18n.t({ uz: 'Ma\'lumotlar yuklanmadi. Internetni tekshirib, qayta urining.', kr: 'Маълумотлар юкланмади. Интернетни текшириб, қайта уриниб кўринг.' }) }}</p>
      <button type="button" class="btn-brand mt-4" @click="load">{{ i18n.t({ uz: 'Qayta urinish', kr: 'Қайта уриниш' }) }}</button>
    </div>

    <!-- ═══ KABINET ═══ -->
    <template v-else-if="cabinet">
      <header class="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div class="min-w-0 flex-1 basis-64">
          <h1 class="page-title">
            {{ cabinet.school.name }}
            <!-- schools:demo bilan yaratilgan savdo namunasi: ma'lumotlar o'ylab topilgan. -->
            <span v-if="cabinet.school.is_demo" class="demo-badge" :title="i18n.t({ uz: 'O\'quvchilar va natijalar o\'ylab topilgan', kr: 'Ўқувчилар ва натижалар ўйлаб топилган' })">
              {{ i18n.t({ uz: 'Namuna', kr: 'Намуна' }) }}
            </span>
            <button type="button" class="edit" :aria-label="i18n.t({ uz: 'Avtomaktab nomini o\'zgartirish', kr: 'Автомактаб номини ўзгартириш' })" @click="startEdit">
              <AppIcon name="settings" :size="17" />
            </button>
          </h1>
          <p class="mt-1 text-sm" style="color: var(--text-3)">
            <template v-if="cabinet.seats.total">
              {{ i18n.t({
                uz: `${cabinet.seats.left} ta bo'sh joy, jami ${cabinet.seats.total} ta`,
                kr: `${cabinet.seats.left} та бўш жой, жами ${cabinet.seats.total} та`
              }) }}
            </template>
            <template v-else>{{ i18n.t({ uz: 'Hali joy sotib olinmagan', kr: 'Ҳали жой сотиб олинмаган' }) }}</template>
          </p>
        </div>
        <button v-if="cabinet.seats.total" type="button" class="btn-brand" @click="openAdd">
          <AppIcon name="plus" :size="17" />
          {{ cabinet.seats.left
            ? i18n.t({ uz: 'O\'quvchi qo\'shish', kr: 'Ўқувчи қўшиш' })
            : i18n.t({ uz: 'Joy sotib olish', kr: 'Жой сотиб олиш' }) }}
        </button>
      </header>

      <div v-if="payState" class="note" :class="payState === 'ok' ? 'note-ok' : 'note-wait'" role="status">
        <template v-if="payState === 'ok'">{{ i18n.t({ uz: 'To\'lov qabul qilindi, joylar ochildi. Endi o\'quvchi qo\'shishingiz mumkin.', kr: 'Тўлов қабул қилинди, жойлар очилди. Энди ўқувчи қўшишингиз мумкин.' }) }}</template>
        <template v-else-if="payState === 'checking'">{{ i18n.t({ uz: 'To\'lov tekshirilmoqda…', kr: 'Тўлов текширилмоқда…' }) }}</template>
        <template v-else>{{ i18n.t({ uz: 'To\'lov hali tasdiqlanmadi. To\'lagan bo\'lsangiz, bir necha daqiqadan keyin sahifani yangilang.', kr: 'Тўлов ҳали тасдиқланмади. Тўлаган бўлсангиз, бир неча дақиқадан кейин саҳифани янгиланг.' }) }}</template>
      </div>
      <div v-if="cabinet.pending_order" class="note note-wait" role="status">
        {{ i18n.t({
          uz: `Kartaga to'lov tekshirilmoqda: ${cabinet.pending_order.seats} o'quvchi, ${formatSum(cabinet.pending_order.amount)} so'm. Tasdiqlangach joylar shu yerda ochiladi.`,
          kr: `Картага тўлов текширилмоқда: ${cabinet.pending_order.seats} ўқувчи, ${formatSum(cabinet.pending_order.amount)} сўм. Тасдиқлангач жойлар шу ерда очилади.`
        }) }}
      </div>

      <div class="tabs" role="tablist">
        <button v-for="t in tabs" :key="t.id" type="button" role="tab" class="tab" :aria-selected="tab === t.id" @click="tab = t.id">{{ t.label }}</button>
      </div>

      <!-- O'quvchilar -->
      <section v-if="tab === 'students'">
        <SchoolStudents v-if="students.length" v-model:group="group" :students="students" />
        <div v-else class="card empty">
          <h2>{{ cabinet.seats.total
            ? i18n.t({ uz: 'Birinchi o\'quvchilarni qo\'shing', kr: 'Биринчи ўқувчиларни қўшинг' })
            : i18n.t({ uz: 'Avval tarif tanlang', kr: 'Аввал тариф танланг' }) }}</h2>
          <p>{{ cabinet.seats.total
            ? i18n.t({ uz: 'Ismlar ro\'yxatini qo\'yasiz, sayt har biriga login va parol beradi.', kr: 'Исмлар рўйхатини қўясиз, сайт ҳар бирига логин ва пароль беради.' })
            : i18n.t({ uz: 'Joylar ochilgach, o\'quvchilarni shu yerda qo\'shasiz va natijalarini kuzatasiz.', kr: 'Жойлар очилгач, ўқувчиларни шу ерда қўшасиз ва натижаларини кузатасиз.' }) }}</p>
          <button type="button" class="btn-brand mt-5" @click="openAdd">
            {{ cabinet.seats.left ? i18n.t({ uz: 'O\'quvchi qo\'shish', kr: 'Ўқувчи қўшиш' }) : i18n.t({ uz: 'Tariflarni ko\'rish', kr: 'Тарифларни кўриш' }) }}
          </button>
        </div>
      </section>

      <!-- Zaif mavzular -->
      <section v-else-if="tab === 'topics'">
        <select v-if="groups.length" v-model="group" class="input w-auto mb-4" :aria-label="i18n.t({ uz: 'Guruh', kr: 'Гуруҳ' })">
          <option value="">{{ i18n.t({ uz: 'Barcha guruhlar', kr: 'Барча гуруҳлар' }) }}</option>
          <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
        </select>
        <SchoolTopics :group="group" />
      </section>

      <!-- Tarif va joylar -->
      <section v-else>
        <SchoolTariffs buyable @paid="onPaid" @sent="loadCabinet().catch(() => {})" />
        <div v-if="cabinet.packages.length" class="card mt-6 p-5">
          <h2 class="text-base font-semibold" style="color: var(--text-1)">{{ i18n.t({ uz: 'Olingan paketlar', kr: 'Олинган пакетлар' }) }}</h2>
          <ul class="mt-3">
            <li v-for="p in cabinet.packages" :key="p.id" class="pkg">
              <span class="font-semibold" style="color: var(--text-1)">{{ i18n.t({ uz: `${p.seats} o'quvchi, ${p.days} kundan`, kr: `${p.seats} ўқувчи, ${p.days} кундан` }) }}</span>
              <span>{{ i18n.t({ uz: `${p.used} ta joy ishlatilgan`, kr: `${p.used} та жой ишлатилган` }) }}</span>
              <span>{{ p.amount ? `${formatSum(p.amount)} ${i18n.t({ uz: 'so\'m', kr: 'сўм' })}` : i18n.t({ uz: 'Admin bergan', kr: 'Админ берган' }) }}</span>
              <span>{{ shortDate(p.activated_at) }}</span>
            </li>
          </ul>
        </div>
      </section>

      <SchoolAddStudents
        :open="adding" :seats="cabinet.seats" :groups="groups" :existing="students.map(s => s.full_name)"
        @close="adding = false" @added="onAdded" @buy="toSeats"
      />
      <SchoolCredentials :items="credentials" :school-name="cabinet.school.name" @close="credentials = []" />

      <AppModal :open="editing" :busy="saving" :title="i18n.t({ uz: 'Avtomaktab ma\'lumotlari', kr: 'Автомактаб маълумотлари' })" @close="editing = false">
        <form class="grid gap-4" @submit.prevent="saveSchool">
          <div><label class="label" for="edit-name">{{ i18n.t({ uz: 'Avtomaktab nomi', kr: 'Автомактаб номи' }) }}</label><input id="edit-name" v-model="form.name" class="input" required minlength="2" maxlength="120"></div>
          <div><label class="label" for="edit-phone">{{ i18n.t({ uz: 'Telefon (ixtiyoriy)', kr: 'Телефон (ихтиёрий)' }) }}</label><input id="edit-phone" v-model="form.phone" class="input" type="tel" inputmode="tel" placeholder="90 123 45 67"></div>
          <p v-if="formError" class="err" role="alert">{{ formError }}</p>
          <button type="submit" class="btn-brand" :disabled="saving">{{ i18n.t({ uz: 'Saqlash', kr: 'Сақлаш' }) }}</button>
        </form>
      </AppModal>
    </template>

    <!-- ═══ KABINETI YO'Q ═══ -->
    <template v-else>
      <header class="max-w-3xl">
        <h1 class="page-title landing-title">{{ i18n.t({ uz: 'Butun guruhingiz bitta kabinetda', kr: 'Бутун гуруҳингиз битта кабинетда' }) }}</h1>
        <p class="mt-3 text-base leading-relaxed" style="color: var(--text-3)">
          {{ i18n.t({
            uz: 'Avtomaktablar uchun Avtoprav: o\'quvchilaringizga Premium ochib berasiz va imtihonga kim tayyor ekanini ko\'rib turasiz.',
            kr: 'Автомактаблар учун Avtoprav: ўқувчиларингизга Премиум очиб берасиз ва имтиҳонга ким тайёр эканини кўриб турасиз.'
          }) }}
        </p>
      </header>

      <ul class="benefits">
        <li v-for="b in benefits" :key="b.title">
          <span class="b-icon"><AppIcon :name="b.icon" :size="19" /></span>
          <div>
            <h2>{{ b.title }}</h2>
            <p>{{ b.text }}</p>
          </div>
        </li>
      </ul>

      <div v-if="registered" ref="setupEl" class="card p-5 sm:p-6 mt-8 max-w-3xl">
        <h2 class="text-lg font-bold" style="color: var(--text-1)">{{ i18n.t({ uz: 'Kabinet ochish', kr: 'Кабинет очиш' }) }}</h2>
        <p class="mt-1 text-sm" style="color: var(--text-3)">{{ i18n.t({ uz: 'Bepul. To\'lovni keyin, tarif tanlaganda qilasiz.', kr: 'Бепул. Тўловни кейин, тариф танлаганда қиласиз.' }) }}</p>
        <form class="mt-4 grid gap-4 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end" @submit.prevent="saveSchool">
          <div><label class="label" for="school-name">{{ i18n.t({ uz: 'Avtomaktab nomi', kr: 'Автомактаб номи' }) }}</label><input id="school-name" v-model="form.name" class="input" required minlength="2" maxlength="120"></div>
          <div><label class="label" for="school-phone">{{ i18n.t({ uz: 'Telefon (ixtiyoriy)', kr: 'Телефон (ихтиёрий)' }) }}</label><input id="school-phone" v-model="form.phone" class="input" type="tel" inputmode="tel" placeholder="90 123 45 67"></div>
          <button type="submit" class="btn-brand" :disabled="saving">{{ i18n.t({ uz: 'Ochish', kr: 'Очиш' }) }}</button>
        </form>
        <p v-if="formError" class="err mt-3" role="alert">{{ formError }}</p>
      </div>
      <div v-else class="mt-8 flex flex-wrap gap-3">
        <NuxtLink to="/register?redirect=/avtomaktab" class="btn-brand">{{ i18n.t({ uz: 'Ro\'yxatdan o\'tib, kabinet ochish', kr: 'Рўйхатдан ўтиб, кабинет очиш' }) }}</NuxtLink>
        <NuxtLink to="/login?redirect=/avtomaktab" class="btn-outline h-11">{{ i18n.t({ uz: 'Hisobim bor', kr: 'Ҳисобим бор' }) }}</NuxtLink>
      </div>

      <h2 class="mt-10 mb-4 text-xl font-bold" style="color: var(--text-1)">{{ i18n.t({ uz: 'Tariflar', kr: 'Тарифлар' }) }}</h2>
      <SchoolTariffs @choose="onChoose" />
      <p class="mt-5 text-sm" style="color: var(--text-3)">
        {{ i18n.t({ uz: 'Boshqa son yoki sinov muddati kerakmi?', kr: 'Бошқа сон ёки синов муддати керакми?' }) }}
        <a href="https://t.me/avtoprav_admin" target="_blank" rel="noopener" class="font-semibold underline" style="color: var(--primary-ink)">@avtoprav_admin</a>
        {{ i18n.t({ uz: 'ga yozing.', kr: 'га ёзинг.' }) }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.page-title { font-size: 1.625rem; font-weight: 700; letter-spacing: -0.025em; line-height: 1.2; color: var(--text-1); overflow-wrap: anywhere; }
.landing-title { font-size: clamp(1.75rem, 1.2rem + 2.2vw, 2.75rem); font-weight: 800; line-height: 1.1; text-wrap: balance; }
.demo-badge { display: inline-block; margin-left: 0.4rem; padding: 0.2rem 0.6rem; vertical-align: middle; border-radius: 999px; font-size: 0.75rem; font-weight: 700; letter-spacing: 0; color: var(--warn-ink); background: var(--warn-soft); }
.edit { display: inline-grid; place-items: center; width: 2.25rem; height: 2.25rem; vertical-align: middle; border-radius: 0.625rem; color: var(--text-4); }
.edit:hover { background: var(--surface-inset); color: var(--text-1); }

.note { margin-top: 1rem; padding: 0.8rem 1.1rem; border-radius: 0.875rem; font-size: 0.875rem; font-weight: 500; line-height: 1.45; }
.note-ok { background: color-mix(in srgb, var(--ok) 14%, transparent); color: var(--ok-ink); }
.note-wait { background: var(--warn-soft); color: var(--warn-ink); }

.tabs { display: flex; gap: 1.5rem; margin: 1.5rem 0 1.25rem; overflow-x: auto; border-bottom: 1px solid var(--divider); }
.tab { padding: 0.65rem 0; min-height: 2.75rem; white-space: nowrap; font-size: 0.9375rem; font-weight: 500; color: var(--text-3); border-bottom: 2px solid transparent; }
@media (max-width: 480px) { .tabs { gap: 1.1rem; } .tab { font-size: 0.875rem; } }
.tab:hover { color: var(--text-1); }
.tab[aria-selected="true"] { color: var(--primary-ink); font-weight: 600; border-color: var(--primary); }
.tab:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }

.empty { padding: 2.5rem 1.5rem; text-align: center; }
.empty h2 { font-size: 1.125rem; font-weight: 700; color: var(--text-1); }
.empty p { margin: 0.4rem auto 0; max-width: 28rem; font-size: 0.9375rem; line-height: 1.5; color: var(--text-3); }

.pkg { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 0.25rem 1rem; padding: 0.75rem 0; border-top: 1px solid var(--divider); font-size: 0.875rem; color: var(--text-3); font-variant-numeric: tabular-nums; }
.pkg:first-child { border-top: 0; }

.benefits { display: grid; gap: 1.25rem 2rem; margin-top: 2rem; }
@media (min-width: 900px) { .benefits { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.benefits li { display: flex; gap: 0.85rem; }
.b-icon { width: 2.5rem; height: 2.5rem; flex-shrink: 0; display: grid; place-items: center; border-radius: 0.75rem; color: var(--primary-ink); background: var(--primary-soft); }
.benefits h2 { font-size: 0.9375rem; font-weight: 700; line-height: 1.35; color: var(--text-1); }
.benefits p { margin-top: 0.25rem; font-size: 0.875rem; line-height: 1.5; color: var(--text-3); }
</style>
