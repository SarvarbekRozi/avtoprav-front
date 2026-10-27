<script setup lang="ts">
/**
 * Mehmon ismini so'raydigan oyna (PATCH /me/name — mehmonga ham ochiq).
 *
 * `gate` — bellashuvga kirishdan oldin: ismsiz o'ynab bo'lmaydi, raqib
 * "Mehmon" emas, ismini ko'rsin. `edit` — yozilgan ismni o'zgartirish.
 */
const props = withDefaults(defineProps<{ open: boolean, mode?: 'gate' | 'edit' }>(), { mode: 'gate' })
const emit = defineEmits<{ saved: [], close: [] }>()

const auth = useAuthStore()
const i18n = useI18n()

const name = ref('')
const saving = ref(false)
const error = ref('')
const input = ref<HTMLInputElement | null>(null)

watch(() => props.open, async (open) => {
  if (import.meta.client) document.body.style.overflow = open ? 'hidden' : ''
  if (!open) return
  name.value = (auth.user?.full_name || '').trim()
  error.value = ''
  await nextTick()
  input.value?.focus()
})

async function save() {
  const value = name.value.trim().replace(/\s+/g, ' ')
  if (value.length < 2) {
    error.value = i18n.t({ uz: 'Ismingizni yozing (kamida 2 harf).', kr: 'Исмингизни ёзинг (камида 2 ҳарф).' })
    input.value?.focus()
    return
  }
  saving.value = true
  error.value = ''
  try {
    const res = await apiFetch<{ user: any }>('/me/name', { method: 'PATCH', body: { full_name: value } })
    auth.user = res.user
    emit('saved')
  }
  catch (e: any) {
    error.value = e?.data?.errors?.full_name?.[0] || e?.data?.message
      || i18n.t({ uz: 'Saqlab bo‘lmadi. Qayta urining.', kr: 'Сақлаб бўлмади. Қайта урининг.' })
  }
  finally {
    saving.value = false
  }
}

function close() {
  if (!saving.value) emit('close')
}

function onEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) close()
}
onMounted(() => document.addEventListener('keydown', onEsc))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onEsc)
  if (import.meta.client && props.open) document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0">
      <div v-if="open" class="gn-backdrop" role="dialog" aria-modal="true" aria-labelledby="guest-name-title" @click="close">
        <form class="gn-card anim-in" @click.stop @submit.prevent="save">
          <button type="button" class="gn-close" :aria-label="i18n.t({ uz: 'Yopish', kr: 'Ёпиш' })" @click="close">
            <AppIcon name="x" :size="18" />
          </button>

          <div class="flex justify-center"><GlossIcon icon="user" tone="blue" :size="60" /></div>

          <h2 id="guest-name-title" class="gn-title">
            {{ mode === 'edit'
              ? i18n.t({ uz: 'Ismni o‘zgartirish', kr: 'Исмни ўзгартириш' })
              : i18n.t({ uz: 'Ismingizni yozing', kr: 'Исмингизни ёзинг' }) }}
          </h2>
          <p class="gn-body">
            {{ i18n.t({
              uz: 'Raqibingiz sizni shu ism bilan ko‘radi. Ro‘yxatdan o‘tish shart emas.',
              kr: 'Рақибингиз сизни шу исм билан кўради. Рўйхатдан ўтиш шарт эмас.',
            }) }}
          </p>

          <input ref="input" v-model="name" type="text" maxlength="40" autocomplete="given-name" enterkeyhint="go"
                 class="input input-lg w-full mt-5" :aria-invalid="!!error"
                 :placeholder="i18n.t({ uz: 'Masalan: Yusuf', kr: 'Масалан: Юсуф' })">
          <p v-if="error" class="mt-2 text-left text-xs" style="color: var(--danger-ink);">{{ error }}</p>

          <button type="submit" class="btn-primary btn-lg w-full mt-4 justify-center" :disabled="saving">
            <AppIcon v-if="!saving && mode === 'gate'" name="swords" :size="18" />
            {{ saving
              ? i18n.t({ uz: 'Saqlanmoqda…', kr: 'Сақланмоқда…' })
              : mode === 'edit'
                ? i18n.t({ uz: 'Saqlash', kr: 'Сақлаш' })
                : i18n.t({ uz: 'Davom etish', kr: 'Давом этиш' }) }}
          </button>
        </form>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.gn-backdrop {
  position: fixed;
  inset: 0;
  /* To'lov va taklif oynalari bilan bir qatorda (60); onboarding (100) undan yuqori. */
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(4px);
}
.gn-card {
  position: relative;
  width: 100%;
  max-width: 24rem;
  padding: 2rem 1.5rem 1.5rem;
  border-radius: 1.5rem;
  text-align: center;
  background: var(--surface);
  box-shadow: var(--shadow-lift);
}
.gn-close {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 9999px;
  color: var(--text-3);
  transition: background 0.15s, color 0.15s;
}
.gn-close:hover { background: var(--surface-inset); color: var(--text-1); }
.gn-title {
  margin-top: 1rem;
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.3;
  color: var(--text-1);
}
.gn-body {
  margin-top: 0.5rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--text-3);
}
</style>
