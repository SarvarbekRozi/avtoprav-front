<script setup lang="ts">
/** Umumiy oyna: fon, sarlavha, Escape va tashqariga bosib yopish. */
const props = withDefaults(defineProps<{
  open: boolean
  title: string
  wide?: boolean
  /** So'rov ketayotganda yopib bo'lmasin. */
  busy?: boolean
}>(), { wide: false, busy: false })

const emit = defineEmits<{ close: [] }>()
const i18n = useI18n()
const titleId = useId()

function close() {
  if (!props.busy) emit('close')
}
function onEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) close()
}

watch(() => props.open, (open) => {
  if (import.meta.client) document.body.style.overflow = open ? 'hidden' : ''
})
onMounted(() => document.addEventListener('keydown', onEsc))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onEsc)
  if (props.open) document.body.style.overflow = ''
})
</script>

<template>
  <ClientOnly>
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="open" class="modal-backdrop" role="dialog" aria-modal="true" :aria-labelledby="titleId" @mousedown.self="close">
          <div class="modal" :class="wide && 'modal-wide'">
            <div class="modal-head">
              <h2 :id="titleId" class="modal-title">{{ title }}</h2>
              <button type="button" class="modal-x" :disabled="busy" :aria-label="i18n.t({ uz: 'Yopish', kr: 'Ёпиш' })" @click="close">
                <AppIcon name="x" :size="18" />
              </button>
            </div>
            <slot />
          </div>
        </div>
      </Transition>
    </Teleport>
  </ClientOnly>
</template>

<style scoped>
.modal-backdrop {
  position: fixed; inset: 0; z-index: 60;
  display: flex; align-items: flex-end; justify-content: center;
  background: rgba(10, 14, 24, 0.55);
  backdrop-filter: blur(6px);
}
@media (min-width: 640px) { .modal-backdrop { align-items: center; padding: 1.5rem; } }
.modal {
  width: 100%; max-width: 28rem; max-height: 92vh; overflow-y: auto;
  padding: 1.35rem 1.35rem 1.5rem;
  background: var(--surface);
  border: 1px solid var(--border-soft);
  border-radius: 1.25rem 1.25rem 0 0;
  box-shadow: 0 28px 72px -24px rgba(10, 14, 24, 0.55);
}
@media (min-width: 640px) { .modal { border-radius: 1.25rem; } }
.modal-wide { max-width: 42rem; }
.modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; margin-bottom: 0.9rem; }
.modal-title { font-size: 1.125rem; font-weight: 700; letter-spacing: -0.015em; line-height: 1.35; color: var(--text-1); }
.modal-x {
  width: 2.25rem; height: 2.25rem; margin: -0.35rem -0.35rem 0 0;
  display: grid; place-items: center; flex-shrink: 0;
  border-radius: 0.625rem; color: var(--text-4);
}
.modal-x:hover:not(:disabled) { background: var(--surface-inset); color: var(--text-1); }
.modal-x:disabled { opacity: .4; }

.modal-enter-active, .modal-leave-active { transition: opacity .18s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>
