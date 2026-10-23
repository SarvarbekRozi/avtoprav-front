<script setup lang="ts">
/**
 * "Avtoprav endi Google Play'da" e'loni — bosh sahifada, imtihon kartasidan
 * oldin turadi.
 *
 * Kimga KO'RINMAYDI:
 *  - iPhone/iPad: Google Play yo'q, tugma ularga hech narsa bermaydi.
 *  - yopganlarga: "×" bosilsa DISMISS_DAYS kun ko'rinmaydi (localStorage).
 *    Butunlay emas — ilova yangilanib, odam fikrini o'zgartirishi mumkin.
 *
 * Ko'rinish faqat klientda aniqlanadi (`onMounted`): user agent va
 * localStorage SSR'da yo'q, server bilan klient farq qilsa hidratsiya buziladi.
 */
const i18n = useI18n()

// `referrer` — Play Console'ning "Acquisition" hisobotida bu o'rnatishlar
// Instagram reklamasidan (/play) alohida ko'rinishi uchun.
const PLAY_URL = 'https://play.google.com/store/apps/details?id=uz.avtoprav.avtoprav'
  + '&referrer=utm_source%3Davtoprav_site%26utm_medium%3Dbanner%26utm_campaign%3Dhome_card'

// Kalit nomi o'zgarsa, ilgari yopganlarga ham e'lon qaytadan chiqadi
// (v2: muddat 14 kundan 3 kunga tushganda hammaga qayta ko'rsatildi).
const DISMISS_KEY = 'app-banner-dismissed-at-v2'
const DISMISS_DAYS = 3

const visible = ref(false)

onMounted(() => {
  const ua = navigator.userAgent || ''
  // iPadOS 13+ o'zini Mac deb tanishtiradi — sensorli ekran bilan ajratiladi.
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  if (isIOS) return

  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0)
    if (at && Date.now() - at < DISMISS_DAYS * 86_400_000) return
  }
  catch { /* privacy rejimida localStorage yopiq — e'lon shunchaki ko'rinadi */ }

  visible.value = true
})

function dismiss() {
  visible.value = false
  try { localStorage.setItem(DISMISS_KEY, String(Date.now())) }
  catch { /* saqlanmasa keyingi safar yana chiqadi — zarari yo'q */ }
}

/**
 * Telegram Mini App ichida oddiy havola o'sha WebView'da ochiladi va Play
 * Market ilovasiga o'tmaydi. `openLink` uni tashqi brauzerga beradi — Android
 * u yerdan Play Market'ni o'zi ochadi.
 */
function open(e: MouseEvent) {
  if (!isTelegramWebAppContext()) return
  const tg = useTelegramWebApp()
  if (typeof tg?.openLink === 'function') {
    e.preventDefault()
    tg.openLink(PLAY_URL)
  }
}
</script>

<template>
  <Transition leave-active-class="transition-opacity duration-200" leave-to-class="opacity-0">
    <!-- Bir qatorga faqat `xl` dan boshlab: undan tor kontent ustunida (1024px
         ekran, 280px sidebar) tugma matnni ~230px ga siqib, u 4 qatorga
         cho'zilardi (o'lchangan). Torroqda tugma matn ostiga tushadi. -->
    <section v-if="visible" class="card relative p-4 sm:p-5 flex flex-wrap xl:flex-nowrap items-center gap-x-4 gap-y-3.5"
             aria-labelledby="app-banner-title">
      <img src="/logo-mark.svg" alt="" aria-hidden="true" width="56" height="56"
           class="shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-[14px]" />

      <!-- `pr-7` — o'ng yuqoridagi "×" tugmasi matn ustiga tushmasin.
           xl dan torroqda asos "qator minus ikonka": oddiy `flex-1` (asos 0)
           bilan tugma birinchi qatorga sig'ib qolar va o'tmasdi. -->
      <div class="min-w-0 flex-[1_1_calc(100%-64px)] sm:flex-[1_1_calc(100%-72px)] xl:flex-1 pr-7 xl:pr-2">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 id="app-banner-title" class="text-[15.5px] sm:text-[17px] font-semibold leading-tight">
            {{ i18n.t({ uz: 'Avtoprav endi Google Play\'da!', kr: 'Автоправ энди Google Play\'да!' }) }}
          </h2>
          <span class="new-chip">{{ i18n.t({ uz: 'Yangi', kr: 'Янги' }) }}</span>
        </div>
        <p class="text-[13px] sm:text-[13.5px] leading-snug mt-1" style="color: var(--text-3);">
          {{ i18n.t({
            uz: 'Testlarni telefoningizda qulay yeching. Shu hisob bilan kirsangiz, natijalaringiz saqlanib qoladi.',
            kr: 'Тестларни телефонингизда қулай ечинг. Шу ҳисоб билан кирсангиз, натижаларингиз сақланиб қолади.',
          }) }}
        </p>
      </div>

      <!-- Mobilda tugma to'liq kenglikda, matn ostida: 375px da matn bilan
           yonma-yon qo'yilsa ustun ~120px ga siqilib, gap 5 qatorga cho'zilardi.
           sm–xl oralig'ida esa matn ostida, ikonka kengligicha (56 + 16px)
           surilgan — matn bilan bir chiziqda boshlanadi. `xl:mr-8` — bir
           qatorda "×" tugmasi shu tugmaning o'ng yuqori burchagiga tushardi. -->
      <a :href="PLAY_URL" target="_blank" rel="noopener"
         class="dl-btn w-full sm:w-auto sm:ml-[72px] xl:ml-0 xl:mr-8 shrink-0" @click="open">
        <AppIcon name="download" :size="17" />
        {{ i18n.t({ uz: 'Google Play\'dan yuklab olish', kr: 'Google Play\'дан юклаб олиш' }) }}
      </a>

      <button type="button" class="close-btn absolute top-2 right-2 sm:top-2.5 sm:right-2.5 h-8 w-8 rounded-lg grid place-items-center"
              :aria-label="i18n.t({ uz: 'E\'lonni yopish', kr: 'Эълонни ёпиш' })"
              @click="dismiss">
        <AppIcon name="x" :size="16" />
      </button>
    </section>
  </Transition>
</template>

<style scoped>
.new-chip {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 600;
  background: var(--primary-soft);
  color: var(--primary);
}

/* Do'kon tugmalariga o'xshash qorong'i tugma. Qorong'i rejimda ranglar
   almashadi (`--text-1` yorug' bo'ladi) — qora fonda qora tugma ko'rinmasdi. */
.dl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: 46px;
  padding: 0 1.25rem;
  border-radius: 14px;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  background: var(--text-1);
  color: var(--surface);
  transition: transform .2s, box-shadow .2s;
}
.dl-btn:hover { transform: translateY(-1px); box-shadow: var(--shadow-lift); }
.dl-btn:active { transform: translateY(0); }

.close-btn { color: var(--text-4); transition: background .15s, color .15s; }
.close-btn:hover { background: var(--surface-inset); color: var(--text-2); }

@media (prefers-reduced-motion: reduce) {
  .dl-btn, .dl-btn:hover { transition: none; transform: none; }
}
</style>
