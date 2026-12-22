<script setup lang="ts">
/** O'quvchi qo'shish oynasi: ismlar ro'yxati (har qatorda bitta) va guruh. */
import type { SchoolSeats, StudentCredentials } from '~/utils/school'

const props = defineProps<{ open: boolean, seats: SchoolSeats, groups: string[], existing: string[] }>()
const emit = defineEmits<{ close: [], added: [StudentCredentials[]], buy: [] }>()

const i18n = useI18n()
const text = ref('')
const group = ref('')
const busy = ref(false)
const done = ref(0)
const error = ref('')
const listId = useId()

const parsed = computed(() => parseStudentNames(text.value))
const count = computed(() => parsed.value.names.length)
const tooMany = computed(() => count.value > props.seats.left)

/** Bir xil ism xato emas (adash bo'lishi mumkin), lekin ikki marta qo'yib yuborish oson. */
const duplicates = computed(() => {
  const seen = new Set(props.existing.map(n => n.toLowerCase()))
  const twice = new Set<string>()
  for (const name of parsed.value.names) {
    const key = name.toLowerCase()
    if (seen.has(key)) twice.add(name)
    seen.add(key)
  }
  return [...twice]
})

const canSubmit = computed(() => count.value > 0 && !tooMany.value && !parsed.value.invalid.length && !busy.value)

watch(() => props.open, (open) => { if (open) error.value = '' })

async function submit() {
  if (!canSubmit.value) return
  busy.value = true
  error.value = ''
  done.value = 0
  const names = parsed.value.names
  const added: StudentCredentials[] = []
  try {
    // Parol xeshi sekin hisoblanadi — katta ro'yxat bo'laklab yuboriladi.
    for (let i = 0; i < names.length; i += SCHOOL_ADD_LIMIT) {
      const res = await apiFetch<{ data: StudentCredentials[] }>('/school/students', {
        method: 'POST',
        body: { names: names.slice(i, i + SCHOOL_ADD_LIMIT), group: group.value.trim() || null },
      })
      added.push(...res.data)
      done.value = added.length
    }
    text.value = ''
    emit('close')
  }
  catch (e) {
    error.value = apiErrorMessage(e, i18n.t({ uz: 'O\'quvchilar qo\'shilmadi. Qayta urining.', kr: 'Ўқувчилар қўшилмади. Қайта уриниб кўринг.' }))
    // Qo'shilganlar ro'yxatdan chiqadi: qayta bosilganda ikki marta qo'shilmasin.
    if (added.length) text.value = names.slice(added.length).join('\n')
  }
  finally {
    busy.value = false
    // Bir qismi qo'shilgan bo'lsa ham parollarini ko'rsatish shart — ular boshqa chiqmaydi.
    if (added.length) emit('added', added)
  }
}
</script>

<template>
  <AppModal :open="open" :busy="busy" :title="i18n.t({ uz: 'O\'quvchi qo\'shish', kr: 'Ўқувчи қўшиш' })" @close="emit('close')">
    <form @submit.prevent="submit">
      <label class="label" :for="`${listId}-names`">{{ i18n.t({ uz: 'Ism-familiyalar, har qatorda bittadan', kr: 'Исм-фамилиялар, ҳар қаторда биттадан' }) }}</label>
      <textarea
        :id="`${listId}-names`" v-model="text" rows="7" class="input h-auto py-2.5 leading-relaxed resize-y" :disabled="busy"
        :placeholder="i18n.t({ uz: 'Aziz Karimov\nMalika Yusupova', kr: 'Азиз Каримов\nМалика Юсупова' })"
      />
      <p class="hint">{{ i18n.t({ uz: 'Word yoki Excel\'dan ro\'yxatni nusxalab qo\'yishingiz mumkin.', kr: 'Word ёки Excel\'дан рўйхатни нусхалаб қўйишингиз мумкин.' }) }}</p>

      <label class="label mt-4" :for="`${listId}-group`">{{ i18n.t({ uz: 'Guruh (ixtiyoriy)', kr: 'Гуруҳ (ихтиёрий)' }) }}</label>
      <input :id="`${listId}-group`" v-model="group" class="input" maxlength="60" :list="`${listId}-groups`" :disabled="busy" autocomplete="off"
             :placeholder="i18n.t({ uz: 'Masalan: B-12', kr: 'Масалан: B-12' })">
      <datalist :id="`${listId}-groups`"><option v-for="g in groups" :key="g" :value="g" /></datalist>

      <div class="mt-4 text-sm" style="color: var(--text-2)" aria-live="polite">
        <span class="font-semibold">{{ i18n.t({ uz: `${count} ta o'quvchi`, kr: `${count} та ўқувчи` }) }}</span>
        ·
        <span :style="tooMany && { color: 'var(--danger-ink)' }">{{ i18n.t({ uz: `${seats.left} ta bo'sh joy bor`, kr: `${seats.left} та бўш жой бор` }) }}</span>
      </div>

      <div v-if="tooMany" class="msg msg-danger">
        {{ i18n.t({ uz: `Yana ${count - seats.left} ta joy kerak.`, kr: `Яна ${count - seats.left} та жой керак.` }) }}
        <button type="button" class="font-semibold underline" @click="emit('buy')">{{ i18n.t({ uz: 'Joy sotib olish', kr: 'Жой сотиб олиш' }) }}</button>
      </div>
      <div v-if="parsed.invalid.length" class="msg msg-danger">
        {{ i18n.t({ uz: 'Bu qatorlar ismga o\'xshamaydi:', kr: 'Бу қаторлар исмга ўхшамайди:' }) }} {{ parsed.invalid.slice(0, 5).join(', ') }}
      </div>
      <div v-if="duplicates.length" class="msg msg-warn">
        {{ i18n.t({ uz: 'Takrorlangan ismlar:', kr: 'Такрорланган исмлар:' }) }} {{ duplicates.slice(0, 5).join(', ') }}
      </div>
      <div v-if="error" class="msg msg-danger" role="alert">{{ error }}</div>

      <button type="submit" class="btn-brand w-full mt-5" :disabled="!canSubmit">
        {{ busy
          ? i18n.t({ uz: `Qo'shilmoqda… ${done}/${count}`, kr: `Қўшилмоқда… ${done}/${count}` })
          : i18n.t({ uz: 'Qo\'shish va parollarni olish', kr: 'Қўшиш ва паролларни олиш' }) }}
      </button>
    </form>
  </AppModal>
</template>

<style scoped>
.msg { margin-top: 0.65rem; padding: 0.6rem 0.85rem; border-radius: 0.75rem; font-size: 0.8125rem; line-height: 1.45; overflow-wrap: anywhere; }
.msg-danger { color: var(--danger-ink); background: var(--danger-soft); }
.msg-warn { color: var(--warn-ink); background: var(--warn-soft); }
</style>
