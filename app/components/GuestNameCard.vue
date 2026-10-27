<script setup lang="ts">
/**
 * Mehmonning bellashuvdagi ismi: "Raqiblar sizni Yusuf deb ko'radi · O'zgartirish".
 *
 * Faqat ismli MEHMONGA chiqadi: ro'yxatdan o'tganning ismi hisobidan keladi,
 * ismsiz mehmondan esa ism bellashuv tugmasi bosilganda oynada so'raladi
 * (`useGuestNameGate`).
 */
const auth = useAuthStore()
const i18n = useI18n()

const currentName = computed(() => (auth.user?.full_name || '').trim())
const visible = computed(() => !!auth.user?.is_guest && !!currentName.value)
const editing = ref(false)
</script>

<template>
  <div v-if="visible">
    <p class="flex flex-wrap items-center justify-center gap-x-1.5 text-sm" style="color: var(--text-3);">
      <AppIcon name="user" :size="15" />
      {{ i18n.t({ uz: 'Raqiblar sizni', kr: 'Рақиблар сизни' }) }}
      <strong style="color: var(--text-1);">{{ currentName }}</strong>
      {{ i18n.t({ uz: 'deb ko‘radi', kr: 'деб кўради' }) }}
      <button type="button" class="underline font-medium" style="color: var(--primary);" @click="editing = true">
        {{ i18n.t({ uz: 'O‘zgartirish', kr: 'Ўзгартириш' }) }}
      </button>
    </p>
    <GuestNameModal :open="editing" mode="edit" @saved="editing = false" @close="editing = false" />
  </div>
</template>
