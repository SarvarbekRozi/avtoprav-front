<script setup lang="ts">
/**
 * Mehmon uchun ism: ro'yxatdan o'tmasa ham bellashuvda raqib uni "Mehmon"
 * emas, "Yusuf" deb ko'rsin (PATCH /me/name — mehmonga ham ochiq).
 *
 * Faqat MEHMONGA chiqadi: ro'yxatdan o'tganning ismi hisobidan keladi.
 * Ism yozilgan bo'lsa — ixcham qator va "O'zgartirish".
 */
const auth = useAuthStore()
const i18n = useI18n()

const guest = computed(() => !!auth.user?.is_guest)
const currentName = computed(() => (auth.user?.full_name || '').trim())

const editing = ref(false)
const name = ref('')
const saving = ref(false)
const error = ref('')

watch(currentName, (v) => { if (!editing.value) name.value = v }, { immediate: true })

const showForm = computed(() => guest.value && (editing.value || !currentName.value))

async function save() {
  const value = name.value.trim().replace(/\s+/g, ' ')
  if (value.length < 2) {
    error.value = i18n.t({ uz: 'Ismingizni yozing (kamida 2 harf).', kr: 'Исмингизни ёзинг (камида 2 ҳарф).' })
    return
  }
  saving.value = true
  error.value = ''
  try {
    const res = await apiFetch<{ user: any }>('/me/name', { method: 'PATCH', body: { full_name: value } })
    auth.user = res.user
    editing.value = false
  }
  catch (e: any) {
    error.value = e?.data?.errors?.full_name?.[0] || e?.data?.message
      || i18n.t({ uz: 'Saqlab bo‘lmadi. Qayta urining.', kr: 'Сақлаб бўлмади. Қайта урининг.' })
  }
  finally {
    saving.value = false
  }
}

function edit() {
  name.value = currentName.value
  error.value = ''
  editing.value = true
}
</script>

<template>
  <div v-if="guest">
    <form v-if="showForm" class="card p-4 sm:p-5" @submit.prevent="save">
      <label for="guest-name" class="flex items-center gap-2 text-sm font-semibold" style="color: var(--text-1);">
        <AppIcon name="user" :size="16" />
        {{ i18n.t({ uz: 'Raqiblaringiz sizni kim deb ko‘rsin?', kr: 'Рақибларингиз сизни ким деб кўрсин?' }) }}
      </label>
      <p class="mt-1 text-xs" style="color: var(--text-3);">
        {{ i18n.t({ uz: 'Ro‘yxatdan o‘tish shart emas — ismingizni yozing, xolos.', kr: 'Рўйхатдан ўтиш шарт эмас — исмингизни ёзинг, холос.' }) }}
      </p>
      <div class="mt-3 flex gap-2">
        <input id="guest-name" v-model="name" type="text" maxlength="40" autocomplete="given-name"
               class="input flex-1 min-w-0" :placeholder="i18n.t({ uz: 'Masalan: Yusuf', kr: 'Масалан: Юсуф' })">
        <button type="submit" class="btn-primary shrink-0" :disabled="saving">
          {{ saving ? i18n.t({ uz: 'Saqlanmoqda…', kr: 'Сақланмоқда…' }) : i18n.t({ uz: 'Saqlash', kr: 'Сақлаш' }) }}
        </button>
      </div>
      <p v-if="error" class="mt-2 text-xs" style="color: var(--danger-ink);">{{ error }}</p>
    </form>

    <p v-else class="flex flex-wrap items-center justify-center gap-x-1.5 text-sm" style="color: var(--text-3);">
      <AppIcon name="user" :size="15" />
      {{ i18n.t({ uz: 'Raqiblar sizni', kr: 'Рақиблар сизни' }) }}
      <strong style="color: var(--text-1);">{{ currentName }}</strong>
      {{ i18n.t({ uz: 'deb ko‘radi', kr: 'деб кўради' }) }}
      <button type="button" class="underline font-medium" style="color: var(--primary);" @click="edit">
        {{ i18n.t({ uz: 'O‘zgartirish', kr: 'Ўзгартириш' }) }}
      </button>
    </p>
  </div>
</template>
