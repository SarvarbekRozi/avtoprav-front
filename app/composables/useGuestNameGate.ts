/**
 * Ismsiz mehmon bellashuvga kirishdan oldin ismini yozadi: raqib uni
 * "Mehmon" emas, "Yusuf" deb ko'rsin.
 *
 * `guard(amal)` — ism bor bo'lsa amal darhol bajariladi; yo'q bo'lsa oyna
 * ochiladi va ism saqlangach o'sha amal davom etadi (odam tugmani qayta
 * bosishi shart emas). Oynani yopsa — amal bekor.
 *
 * Sahifada `reactive(useGuestNameGate())` qilib, `<GuestNameModal>` ga ulanadi.
 */
export function useGuestNameGate() {
  const auth = useAuthStore()
  const open = ref(false)
  const needsName = computed(() => !!auth.user?.is_guest && !(auth.user?.full_name || '').trim())
  let pending: (() => unknown) | null = null

  function guard(action: () => unknown) {
    if (!needsName.value) return action()
    pending = action
    open.value = true
  }

  function saved() {
    const action = pending
    pending = null
    open.value = false
    action?.()
  }

  function cancel() {
    pending = null
    open.value = false
  }

  return { open, needsName, guard, saved, cancel }
}
