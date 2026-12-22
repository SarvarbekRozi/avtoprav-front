<script setup lang="ts">
/**
 * Avtomaktab tariflari. Narx va sonlar bazadan (`/school/tariffs`) — admin
 * panelda o'zgartirilsa, shu yerda ham darhol o'zgaradi.
 *
 * `buyable` bo'lsa to'lov oynasini ochadi, aks holda `choose` hodisasini
 * beradi (kabinet hali ochilmagan).
 */
import type { SchoolTariff } from '~/utils/school'

const props = defineProps<{ buyable?: boolean }>()
const emit = defineEmits<{ choose: [], paid: [], sent: [] }>()

const i18n = useI18n()

const { data, pending, error, refresh } = useAsyncData('school-tariffs',
  () => apiFetch<{ data: SchoolTariff[], retail: { days: number, amount: number } }>('/school/tariffs'),
  { server: false, lazy: true })

const perStudent = (t: SchoolTariff) => t.amount / t.seats

/** Har kim o'zi olsa qancha bo'lardi — faqat bir xil muddatli tarifda solishtiriladi. */
function savedPercent(t: SchoolTariff): number {
  const retail = data.value?.retail
  if (!retail || retail.days !== t.days) return 0
  return Math.max(0, Math.round((1 - perStudent(t) / retail.amount) * 100))
}

const selected = ref<SchoolTariff | null>(null)
const sheetTariff = computed(() => selected.value && {
  id: String(selected.value.id),
  price: formatSum(selected.value.amount),
  perDay: formatSum(perStudent(selected.value)),
  period: { uz: `${selected.value.seats} o'quvchi`, kr: `${selected.value.seats} ўқувчи` },
})

function pick(t: SchoolTariff) {
  if (props.buyable) selected.value = t
  else emit('choose')
}
</script>

<template>
  <div>
    <div v-if="error" class="card p-5 text-sm flex flex-wrap items-center justify-between gap-3" style="color: var(--text-3)">
      {{ i18n.t({ uz: 'Tariflar yuklanmadi.', kr: 'Тарифлар юкланмади.' }) }}
      <button type="button" class="btn-outline" @click="refresh()">{{ i18n.t({ uz: 'Qayta urinish', kr: 'Қайта уриниш' }) }}</button>
    </div>
    <div v-else-if="!data" class="st-grid" :aria-busy="pending">
      <div v-for="n in 3" :key="n" class="card h-60 animate-pulse" />
    </div>

    <div v-else class="st-grid">
      <article v-for="t in data.data" :key="t.id" class="card st" :class="t.is_popular && 'st-on'">
        <div class="st-top">
          <h3 class="st-seats">{{ i18n.t({ uz: `${t.seats} o'quvchi`, kr: `${t.seats} ўқувчи` }) }}</h3>
          <span v-if="t.is_popular" class="st-badge">{{ i18n.t({ uz: 'Tavsiya etamiz', kr: 'Тавсия этамиз' }) }}</span>
        </div>
        <p class="st-price">{{ formatSum(t.amount) }} <span>{{ i18n.t({ uz: 'so\'m', kr: 'сўм' }) }}</span></p>
        <p class="st-per">
          {{ i18n.t({ uz: 'Bir o\'quvchiga', kr: 'Бир ўқувчига' }) }}
          <s v-if="savedPercent(t) > 0">{{ formatSum(data.retail.amount) }}</s>
          {{ formatSum(perStudent(t)) }} {{ i18n.t({ uz: 'so\'m', kr: 'сўм' }) }}
          <strong v-if="savedPercent(t) > 0">−{{ savedPercent(t) }}%</strong>
        </p>
        <ul class="st-list">
          <li><AppIcon name="check" :size="15" />{{ i18n.t({ uz: `Har bir o'quvchiga ${t.days} kun to'liq Premium`, kr: `Ҳар бир ўқувчига ${t.days} кун тўлиқ Премиум` }) }}</li>
          <li><AppIcon name="check" :size="15" />{{ i18n.t({ uz: `Sizga ham ${t.days} kun Premium`, kr: `Сизга ҳам ${t.days} кун Премиум` }) }}</li>
          <li><AppIcon name="check" :size="15" />{{ i18n.t({ uz: 'Kunlar o\'quvchi qo\'shilgan kundan sanaladi', kr: 'Кунлар ўқувчи қўшилган кундан саналади' }) }}</li>
          <li><AppIcon name="check" :size="15" />{{ i18n.t({ uz: 'Ishlatilmagan joylar kuymaydi', kr: 'Ишлатилмаган жойлар куймайди' }) }}</li>
        </ul>
        <button type="button" class="st-btn" :class="t.is_popular && 'st-btn-on'" @click="pick(t)">
          {{ i18n.t({ uz: 'Tanlash', kr: 'Танлаш' }) }}
        </button>
      </article>
    </div>

    <PaymentSheet school :open="selected !== null" :tariff="sheetTariff" @close="selected = null" @activated="emit('paid')" @sent="emit('sent')" />
  </div>
</template>

<style scoped>
.st-grid { display: grid; gap: 1rem; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 768px) { .st-grid { grid-template-columns: repeat(auto-fit, minmax(15.5rem, 1fr)); } }
.st { display: flex; flex-direction: column; padding: 1.35rem; }
.st-on { border-color: var(--primary); box-shadow: 0 0 0 1px var(--primary), var(--shadow-card); }
.st-top { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.st-seats { font-size: 1.0625rem; font-weight: 700; color: var(--text-1); }
.st-badge { padding: 0.2rem 0.6rem; border-radius: 9999px; font-size: 0.6875rem; font-weight: 600; color: var(--primary-ink); background: var(--primary-soft); }
.st-price { margin-top: 0.85rem; font-size: 1.75rem; font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; font-variant-numeric: tabular-nums; color: var(--text-1); }
.st-price span { font-size: 0.875rem; font-weight: 500; letter-spacing: 0; color: var(--text-3); }
.st-per { margin-top: 0.35rem; font-size: 0.8125rem; color: var(--text-3); }
.st-per strong { margin-left: 0.25rem; font-weight: 700; color: var(--ok-ink); }
.st-list { margin: 1.1rem 0 1.25rem; display: grid; gap: 0.5rem; font-size: 0.8125rem; line-height: 1.4; color: var(--text-2); }
.st-list li { display: flex; gap: 0.5rem; }
.st-list :deep(svg) { flex-shrink: 0; margin-top: 0.1rem; color: var(--ok-strong); }
.st-btn {
  margin-top: auto; height: 2.875rem; border-radius: 0.75rem;
  font-size: 0.9375rem; font-weight: 600;
  color: var(--primary-ink); background: var(--primary-soft);
  transition: filter .15s;
}
.st-btn:hover { filter: brightness(0.97); }
.st-btn:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.st-btn-on { color: var(--primary-contrast); background: var(--primary-strong); }
</style>
