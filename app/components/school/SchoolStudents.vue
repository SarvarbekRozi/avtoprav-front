<script setup lang="ts">
/** O'quvchilar ro'yxati: umumiy sonlar, qidiruv, guruh va saralash. */
import type { SchoolStudentRow } from '~/utils/school'

const props = defineProps<{ students: SchoolStudentRow[] }>()
const group = defineModel<string>('group', { default: '' })

const i18n = useI18n()
const search = ref('')
const idleOnly = ref(false)
const sort = ref<'weak' | 'strong' | 'active' | 'name'>('weak')

const groups = computed(() => [...new Set(props.students.map(s => s.group).filter((g): g is string => !!g))].sort())

/** 7 kundan beri test yechmagan (yoki hech qachon). */
const isIdle = (s: SchoolStudentRow) => (daysAgo(s.last_active_at) ?? Infinity) > 7

const inGroup = computed(() => group.value ? props.students.filter(s => s.group === group.value) : props.students)

const summary = computed(() => {
  const list = inGroup.value
  const total = list.length
  return {
    total,
    active: list.filter(s => !isIdle(s)).length,
    readiness: total ? Math.round(list.reduce((sum, s) => sum + s.readiness, 0) / total) : 0,
    passed: list.filter(s => s.exams_passed > 0).length,
  }
})

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  const list = inGroup.value.filter(s =>
    (!idleOnly.value || isIdle(s))
    && (!q || s.full_name.toLowerCase().includes(q) || s.login.includes(q)))
  const byName = (a: SchoolStudentRow, b: SchoolStudentRow) => a.full_name.localeCompare(b.full_name)
  const compare = {
    weak: (a: SchoolStudentRow, b: SchoolStudentRow) => a.readiness - b.readiness || byName(a, b),
    strong: (a: SchoolStudentRow, b: SchoolStudentRow) => b.readiness - a.readiness || byName(a, b),
    active: (a: SchoolStudentRow, b: SchoolStudentRow) => (b.last_active_at ?? '').localeCompare(a.last_active_at ?? '') || byName(a, b),
    name: byName,
  }[sort.value]
  return [...list].sort(compare)
})

function lastActive(s: SchoolStudentRow): string {
  const d = daysAgo(s.last_active_at)
  if (d === null) return i18n.t({ uz: 'Hali boshlamagan', kr: 'Ҳали бошламаган' })
  if (d <= 0) return i18n.t({ uz: 'Bugun', kr: 'Бугун' })
  if (d === 1) return i18n.t({ uz: 'Kecha', kr: 'Кеча' })
  return i18n.t({ uz: `${d} kun oldin`, kr: `${d} кун олдин` })
}
</script>

<template>
  <div>
    <dl class="tiles">
      <div class="card tile">
        <dt>{{ i18n.t({ uz: 'O\'quvchilar', kr: 'Ўқувчилар' }) }}</dt>
        <dd>{{ summary.total }}</dd>
      </div>
      <div class="card tile">
        <dt>{{ i18n.t({ uz: 'Oxirgi 7 kunda shug\'ullangan', kr: 'Охирги 7 кунда шуғулланган' }) }}</dt>
        <dd>{{ summary.active }}<small>/ {{ summary.total }}</small></dd>
      </div>
      <div class="card tile">
        <dt>{{ i18n.t({ uz: 'O\'rtacha tayyorlik', kr: 'Ўртача тайёрлик' }) }}</dt>
        <dd>{{ summary.readiness }}%</dd>
      </div>
      <div class="card tile">
        <dt>{{ i18n.t({ uz: 'Sinov imtihonidan o\'tgan', kr: 'Синов имтиҳонидан ўтган' }) }}</dt>
        <dd>{{ summary.passed }}<small>/ {{ summary.total }}</small></dd>
      </div>
    </dl>

    <div class="filters">
      <input v-model="search" type="search" class="input f-search" :placeholder="i18n.t({ uz: 'Ism yoki login', kr: 'Исм ёки логин' })" :aria-label="i18n.t({ uz: 'O\'quvchini qidirish', kr: 'Ўқувчини қидириш' })">
      <select v-if="groups.length" v-model="group" class="input f-select" :aria-label="i18n.t({ uz: 'Guruh', kr: 'Гуруҳ' })">
        <option value="">{{ i18n.t({ uz: 'Barcha guruhlar', kr: 'Барча гуруҳлар' }) }}</option>
        <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
      </select>
      <select v-model="sort" class="input f-select" :aria-label="i18n.t({ uz: 'Saralash', kr: 'Саралаш' })">
        <option value="weak">{{ i18n.t({ uz: 'Tayyorligi past', kr: 'Тайёрлиги паст' }) }}</option>
        <option value="strong">{{ i18n.t({ uz: 'Tayyorligi yuqori', kr: 'Тайёрлиги юқори' }) }}</option>
        <option value="active">{{ i18n.t({ uz: 'Yaqinda kirgan', kr: 'Яқинда кирган' }) }}</option>
        <option value="name">{{ i18n.t({ uz: 'Ism bo\'yicha', kr: 'Исм бўйича' }) }}</option>
      </select>
      <label class="f-check">
        <input v-model="idleOnly" type="checkbox">
        {{ i18n.t({ uz: '7 kundan beri shug\'ullanmagan', kr: '7 кундан бери шуғулланмаган' }) }}
      </label>
    </div>

    <div class="card list">
      <div class="r r-head" aria-hidden="true">
        <span>{{ i18n.t({ uz: 'O\'quvchi', kr: 'Ўқувчи' }) }}</span>
        <span>{{ i18n.t({ uz: 'Tayyorlik', kr: 'Тайёрлик' }) }}</span>
        <span>{{ i18n.t({ uz: 'Imtihon', kr: 'Имтиҳон' }) }}</span>
        <span>{{ i18n.t({ uz: 'Testlar', kr: 'Тестлар' }) }}</span>
        <span>{{ i18n.t({ uz: 'To\'g\'ri javob', kr: 'Тўғри жавоб' }) }}</span>
        <span>{{ i18n.t({ uz: 'Oxirgi mashq', kr: 'Охирги машқ' }) }}</span>
        <span>{{ i18n.t({ uz: 'Premium', kr: 'Премиум' }) }}</span>
        <span />
      </div>
      <NuxtLink v-for="s in rows" :key="s.id" :to="`/avtomaktab/${s.id}`" class="r">
        <span class="who">
          <span class="who-name">{{ s.full_name }}</span>
          <span class="who-sub">{{ s.login }}<template v-if="s.group"> · {{ s.group }}</template></span>
        </span>
        <span class="ready">
          <span class="bar"><i :class="`tone-${readinessTone(s.readiness)}`" :style="{ width: `${s.readiness}%` }" /></span>
          <b>{{ s.readiness }}%</b>
        </span>
        <span class="cell"><em>{{ i18n.t({ uz: 'Imtihon', kr: 'Имтиҳон' }) }}</em>{{ s.exams ? `${s.exams_passed} / ${s.exams}` : '—' }}</span>
        <span class="cell"><em>{{ i18n.t({ uz: 'Testlar', kr: 'Тестлар' }) }}</em>{{ s.tests }}</span>
        <span class="cell"><em>{{ i18n.t({ uz: 'To\'g\'ri', kr: 'Тўғри' }) }}</em>{{ s.accuracy === null ? '—' : `${s.accuracy}%` }}</span>
        <span class="cell" :class="isIdle(s) && 'cell-idle'"><em>{{ i18n.t({ uz: 'Oxirgi mashq', kr: 'Охирги машқ' }) }}</em>{{ lastActive(s) }}</span>
        <span class="cell" :class="!s.is_active && 'cell-off'"><em>{{ i18n.t({ uz: 'Premium', kr: 'Премиум' }) }}</em>{{ s.is_active ? shortDate(s.premium_until) : i18n.t({ uz: 'Tugagan', kr: 'Тугаган' }) }}</span>
        <span class="go"><AppIcon name="chev-r" :size="16" /></span>
      </NuxtLink>
      <p v-if="!rows.length" class="p-8 text-center text-sm" style="color: var(--text-3)">
        {{ i18n.t({ uz: 'Bunday o\'quvchi topilmadi', kr: 'Бундай ўқувчи топилмади' }) }}
      </p>
    </div>

    <p class="mt-3 text-xs leading-relaxed" style="color: var(--text-3)">
      {{ i18n.t({
        uz: 'Tayyorlik — o\'quvchi barcha savollarning qancha qismini o\'zlashtirgani. «Imtihon» ustunida: o\'tgan / topshirgan sinov imtihonlari.',
        kr: 'Тайёрлик — ўқувчи барча саволларнинг қанча қисмини ўзлаштиргани. «Имтиҳон» устунида: ўтган / топширган синов имтиҳонлари.'
      }) }}
    </p>
  </div>
</template>

<style scoped>
.tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
@media (min-width: 1024px) { .tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; } }
.tile { display: flex; flex-direction: column; justify-content: space-between; gap: 0.5rem; padding: 1rem 1.15rem; }
.tile dt { font-size: 0.8125rem; line-height: 1.35; color: var(--text-3); }
.tile dd { font-size: 1.625rem; font-weight: 700; letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; color: var(--text-1); }
.tile small { margin-left: 0.3rem; font-size: 0.875rem; font-weight: 500; letter-spacing: 0; color: var(--text-3); }

.filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; margin: 1.25rem 0 0.85rem; }
.f-search { flex: 1 1 14rem; width: auto; }
.f-select { flex: 0 1 auto; width: auto; max-width: 100%; }
.f-check { display: inline-flex; align-items: center; gap: 0.5rem; min-height: 2.75rem; font-size: 0.8125rem; color: var(--text-2); cursor: pointer; }
.f-check input { width: 1.05rem; height: 1.05rem; accent-color: var(--primary); }

.list { overflow: hidden; }
.r {
  display: grid; align-items: center; column-gap: 1rem;
  grid-template-columns: minmax(10rem, 2fr) minmax(8rem, 1.3fr) 5rem 4.5rem 6rem 8.5rem 6rem 1rem;
  padding: 0.75rem 1.15rem;
  border-top: 1px solid var(--divider);
  font-size: 0.875rem; color: var(--text-1);
}
a.r { transition: background .12s; }
a.r:hover { background: var(--surface-hover); }
a.r:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.r-head { border-top: 0; font-size: 0.75rem; font-weight: 600; color: var(--text-3); background: var(--surface-soft); }
.who { min-width: 0; }
.who-name { display: block; font-weight: 600; overflow-wrap: anywhere; }
.who-sub { display: block; margin-top: 0.1rem; font-size: 0.75rem; color: var(--text-3); overflow-wrap: anywhere; }
.ready { display: flex; align-items: center; gap: 0.6rem; }
.ready b { width: 2.6rem; text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
.bar { flex: 1; height: 6px; border-radius: 9999px; background: var(--surface-inset); overflow: hidden; }
.bar i { display: block; height: 100%; border-radius: 9999px; }
.tone-ok { background: var(--ok); }
.tone-warn { background: var(--warn); }
.tone-danger { background: var(--danger); }
.cell { font-variant-numeric: tabular-nums; }
.cell em { display: none; }
.cell-idle { color: var(--text-3); }
.cell-off { color: var(--danger-ink); font-weight: 600; }
.go { color: var(--text-4); }

/* Jadval sig'maydigan kenglikda har o'quvchi alohida kartochka. */
@media (max-width: 1180px) {
  .r-head { display: none; }
  .r { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.7rem 0.75rem; align-items: start; padding: 0.95rem 1rem; }
  a.r:first-of-type { border-top: 0; }
  .who { grid-column: 1 / 3; }
  .ready { grid-column: 3; }
  .ready .bar { display: none; }
  .ready b { width: 100%; font-size: 1.0625rem; font-weight: 700; }
  .cell { font-size: 0.8125rem; }
  .cell em { display: block; margin-bottom: 0.1rem; font-style: normal; font-size: 0.6875rem; font-weight: 400; color: var(--text-3); }
  .r .go { display: none; }
}
@media (max-width: 640px) {
  .f-search { flex-basis: 100%; }
  .f-select { flex: 1 1 8rem; min-width: 0; }
}
</style>
