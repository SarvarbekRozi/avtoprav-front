<script setup lang="ts">
/**
 * O'quvchilarning login-parollari. Parol serverda faqat xesh holida turadi,
 * shuning uchun bu ro'yxat BIR MARTA ko'rinadi: nusxalash yoki chop etish
 * tugmasi bosilmagan bo'lsa, yopishdan oldin ogohlantiramiz.
 */
import type { StudentCredentials } from '~/utils/school'

const props = defineProps<{ items: StudentCredentials[], schoolName: string }>()
const emit = defineEmits<{ close: [] }>()

const i18n = useI18n()
const copied = ref(false)
const saved = ref(false)
const warning = ref(false)
const site = import.meta.client ? window.location.host : 'avtoprav.uz'

watch(() => props.items, () => {
  saved.value = false
  warning.value = false
  copied.value = false
})

async function copyAll() {
  const text = props.items
    .map(s => `${s.full_name}\nLogin: ${s.login}\nParol: ${s.password}`)
    .join('\n\n')
  try {
    await navigator.clipboard.writeText(`${site}/login\n\n${text}`)
    copied.value = saved.value = true
    warning.value = false
    setTimeout(() => { copied.value = false }, 1800)
  }
  catch { /* bufer yopiq — ro'yxat ekranda, chop etish ham bor */ }
}

function print() {
  saved.value = true
  warning.value = false
  window.print()
}

function close() {
  if (!saved.value && !warning.value) {
    warning.value = true
    return
  }
  emit('close')
}
</script>

<template>
  <AppModal :open="items.length > 0" wide :title="i18n.t({ uz: 'Login va parollar', kr: 'Логин ва пароллар' })" @close="close">
    <p class="text-sm leading-relaxed" style="color: var(--text-3)">
      {{ i18n.t({
        uz: 'Parollar faqat hozir ko\'rinadi. Nusxalab oling yoki chop etib, o\'quvchilarga tarqating.',
        kr: 'Пароллар фақат ҳозир кўринади. Нусхалаб олинг ёки чоп этиб, ўқувчиларга тарқатинг.'
      }) }}
    </p>

    <div class="cr-scroll">
      <table class="cr">
        <thead>
          <tr>
            <th>{{ i18n.t({ uz: 'O\'quvchi', kr: 'Ўқувчи' }) }}</th>
            <th>{{ i18n.t({ uz: 'Login', kr: 'Логин' }) }}</th>
            <th>{{ i18n.t({ uz: 'Parol', kr: 'Пароль' }) }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in items" :key="s.login">
            <td>{{ s.full_name }}</td>
            <td class="cr-code">{{ s.login }}</td>
            <td class="cr-code">{{ s.password }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="warning" class="cr-warn" role="alert">
      {{ i18n.t({
        uz: 'Parollar saqlanmadi. Yopsangiz, ularni qayta ko\'rib bo\'lmaydi — faqat yangi parol berish mumkin.',
        kr: 'Пароллар сақланмади. Ёпсангиз, уларни қайта кўриб бўлмайди — фақат янги пароль бериш мумкин.'
      }) }}
    </p>

    <div class="mt-4 flex flex-wrap gap-2">
      <button type="button" class="btn-brand flex-1 min-w-36" @click="copyAll">
        <AppIcon :name="copied ? 'check' : 'copy'" :size="16" />
        {{ copied ? i18n.t({ uz: 'Nusxalandi', kr: 'Нусхаланди' }) : i18n.t({ uz: 'Hammasini nusxalash', kr: 'Ҳаммасини нусхалаш' }) }}
      </button>
      <button type="button" class="btn-outline h-11 flex-1 min-w-36" @click="print">
        {{ i18n.t({ uz: 'Chop etish', kr: 'Чоп этиш' }) }}
      </button>
      <button type="button" class="btn-ghost h-11" @click="close">
        {{ warning ? i18n.t({ uz: 'Baribir yopish', kr: 'Барибир ёпиш' }) : i18n.t({ uz: 'Yopish', kr: 'Ёпиш' }) }}
      </button>
    </div>
  </AppModal>

  <!-- Faqat qog'ozda: har o'quvchiga qirqib beriladigan varaqcha. -->
  <ClientOnly>
    <Teleport to="body">
      <div v-if="items.length" class="school-print" aria-hidden="true">
        <div v-for="s in items" :key="s.login" class="slip">
          <div class="slip-school">{{ schoolName }}</div>
          <div class="slip-name">{{ s.full_name }}<template v-if="s.group"> · {{ s.group }}</template></div>
          <div>{{ i18n.t({ uz: 'Sayt', kr: 'Сайт' }) }}: <b>{{ site }}/login</b></div>
          <div>{{ i18n.t({ uz: 'Login', kr: 'Логин' }) }}: <b class="slip-code">{{ s.login }}</b></div>
          <div>{{ i18n.t({ uz: 'Parol', kr: 'Пароль' }) }}: <b class="slip-code">{{ s.password }}</b></div>
          <div class="slip-note">
            {{ i18n.t({ uz: 'Test natijalaringizni avtomaktab ham ko\'radi.', kr: 'Тест натижаларингизни автомактаб ҳам кўради.' }) }}
          </div>
        </div>
      </div>
    </Teleport>
  </ClientOnly>
</template>

<style scoped>
.cr-scroll { margin-top: 0.9rem; max-height: 45vh; overflow: auto; border: 1px solid var(--border-soft); border-radius: 0.75rem; }
.cr { width: 100%; border-collapse: collapse; font-size: 0.875rem; color: var(--text-1); }
.cr th { position: sticky; top: 0; padding: 0.55rem 0.85rem; text-align: left; font-size: 0.75rem; font-weight: 600; color: var(--text-3); background: var(--surface-soft); }
.cr td { padding: 0.6rem 0.85rem; border-top: 1px solid var(--divider); overflow-wrap: anywhere; }
.cr-code { font-family: ui-monospace, Consolas, monospace; white-space: nowrap; user-select: all; }
.cr-warn { margin-top: 0.85rem; padding: 0.7rem 0.9rem; border-radius: 0.75rem; font-size: 0.8125rem; line-height: 1.45; color: var(--warn-ink); background: var(--warn-soft); }
</style>

<!-- Global: chop etishda sahifaning o'zi yashirinib, faqat varaqchalar qoladi. -->
<style>
.school-print { display: none; }
@media print {
  body:has(> .school-print) { background: #fff !important; overflow: visible !important; }
  body:has(> .school-print) > *:not(.school-print) { display: none !important; }
  .school-print { display: grid; grid-template-columns: 1fr 1fr; color: #000; font-size: 11pt; line-height: 1.5; }
  .school-print .slip { padding: 5mm; border: 1px dashed #888; break-inside: avoid; }
  .school-print .slip-school { font-size: 9pt; color: #444; }
  .school-print .slip-name { font-weight: 700; margin-bottom: 1mm; }
  .school-print .slip-code { font-family: Consolas, monospace; font-size: 12pt; }
  .school-print .slip-note { margin-top: 1mm; font-size: 8pt; color: #444; }
}
</style>
