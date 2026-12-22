export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: [
    '@nuxtjs/tailwindcss',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    '@nuxt/icon',
  ],

  icon: {
    serverBundle: { collections: ['lucide', 'heroicons'] },
    class: 'iconify',
    mode: 'svg',
  },

  // Shriftlar O'ZIMIZDA (npm @fontsource-variable) — Google Fonts CDN'iga
  // so'rov ketmaydi: O'zbekistonda u sekin/bloklangan bo'lishi mumkin, Telegram
  // Mini App ichida esa har qanday tashqi so'rov birinchi chizishni kechiktiradi.
  //
  // ILGARI: tailwind.config.js'da `Inter` yozilgan edi, lekin na @font-face,
  // na havola bor edi — ya'ni Inter HECH QACHON yuklanmagan va sayt tizim
  // shriftiga (Windows'da Segoe UI) tushib qolgan.
  //
  // `wght.css` hamma subsetni sanaydi, lekin har biriga `unicode-range`
  // berilgan — brauzer faqat sahifada ishlatilganini yuklaydi (lotin + kirill).
  css: [
    '@fontsource-variable/inter/wght.css',
    '~/assets/css/main.css',
  ],

  app: {
    head: {
      htmlAttrs: { lang: 'uz' },
      // Brend "Avtoprav" sarlavha/tavsifda bo'lishi shart — Google'da "avtoprav"
      // qidiruvida chiqishi uchun. Sahifa o'z sarlavhasini bersa, brend ortiga qo'shiladi.
      title: 'Avtoprav — Yo\'l harakati qoidalari (YHQ) testlari onlayn',
      titleTemplate: (t?: string) =>
        t && !t.startsWith('Avtoprav') ? `${t} · Avtoprav` : (t || 'Avtoprav — Yo\'l harakati qoidalari (YHQ) testlari onlayn'),
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Avtoprav — O\'zbekiston yo\'l harakati qoidalari (YHQ) bo\'yicha onlayn testlar: imtihon rejimi, biletlar, AI tushuntirish va statistika. Haydovchilik guvohnomasi (prava) imtihoniga bepul tayyorlaning.' },
        { name: 'keywords', content: 'avtoprav, avtoprav uz, yhq test, yo\'l harakati qoidalari, prava test, haydovchilik testi, imtihon, biletlar, avtomaktab, YHQ 2026' },
        { name: 'author', content: 'Avtoprav' },
        { name: 'application-name', content: 'Avtoprav' },
        { name: 'theme-color', content: '#eef2fb' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: 'Avtoprav' },
        // Open Graph (Telegram/Facebook/ijtimoiy ulashishda chiroyli ko'rinish)
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Avtoprav' },
        { property: 'og:title', content: 'Avtoprav — Yo\'l harakati qoidalari (YHQ) testlari onlayn' },
        { property: 'og:description', content: 'O\'zbekiston YHQ bo\'yicha onlayn testlar, imtihon rejimi, biletlar va AI tushuntirish. Prava imtihoniga bepul tayyorlaning.' },
        { property: 'og:url', content: 'https://avtoprav.uz' },
        { property: 'og:image', content: 'https://avtoprav.uz/icon-512.png' },
        { property: 'og:locale', content: 'uz_UZ' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'Avtoprav — YHQ testlari onlayn' },
        { name: 'twitter:description', content: 'O\'zbekiston yo\'l harakati qoidalari bo\'yicha onlayn testlar va imtihon.' },
        { name: 'twitter:image', content: 'https://avtoprav.uz/icon-512.png' },
      ],
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'icon', type: 'image/svg+xml', href: '/logo-mark.svg?v=2' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png?v=2' },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico?v=2' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png?v=2' },
      ],
      // DIQQAT: Telegram initData'sini ushlaydigan inline skript BU YERDA EMAS —
      // u `server/plugins/telegram-init-capture.ts` da. Sabab: u yerda skript
      // `html.head.unshift()` bilan qo'yiladi, ya'ni <head> ning eng boshida
      // bo'lishi KAFOLATLANGAN. Bu yerdagi `script[]` esa boshqa teglar bilan
      // birga tartiblanadi. Ikki joyda takrorlanmasin.
    },
  },

  runtimeConfig: {
    // Faqat SERVERDA (brauzerga chiqmaydi). Backenddagi SSR_API_KEY bilan bir xil
    // bo'lishi SHART — /savollar sahifalari savollar bazasini shu kalit bilan oladi
    // (server/utils/questionBank.ts). Serverda: NUXT_SSR_API_KEY=...
    ssrApiKey: process.env.NUXT_SSR_API_KEY || '',
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'https://admin.avtoprav.uz',
      // Ijtimoiy kirish (Google / Telegram). Skriptlar sahifa ochilganda EMAS,
      // faqat kerak bo'lganda yuklanadi — shuning uchun app.head'da hech narsa yo'q.
      // Google Client ID MAXFIY EMAS — u har bir sahifa kodida ochiq turadi
      // (maxfiysi "client secret", u umuman ishlatilmaydi: ID-token server
      // ichida Google'ning ochiq kalitlari bilan tekshiriladi).
      // Shuning uchun default sifatida shu yerda turadi — aks holda .env
      // gitignore'da bo'lgani uchun serverda bo'sh qolib, tugma chiqmaydi.
      googleClientId: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID
        || '537094352809-6hlgb6evcph2vj89arfkvat2958epcs7.apps.googleusercontent.com',
      telegramBotName: process.env.NUXT_PUBLIC_TELEGRAM_BOT_NAME || 'avtoprav_auto_bot',
      telegramBotId: process.env.NUXT_PUBLIC_TELEGRAM_BOT_ID || '8707751023',
    },
  },

  routeRules: {
    // HTML HECH QACHON KESHLANMASIN.
    //
    // Ilgari hech qanday Cache-Control yuborilmasdi, shuning uchun brauzer va
    // ayniqsa Telegram Mini App webview'i HTML'ni evristik ravishda keshlab
    // qo'yardi. Yangi deploy chiqqach eski HTML eski `_nuxt/*.js` chunk'larini
    // so'raydi — ular allaqachon o'chirilgan, 404/500 keladi va KLIENT ILOVA
    // UMUMAN ISHGA TUSHMAYDI: kirish bajarilmaydi, foydalanuvchi MEHMON bo'lib
    // qoladi. Aynan shu sabab tuzatish chiqqanidan keyin ham xato ko'rinardi.
    //
    // `_nuxt` fayllari esa xesh nomli — ular abadiy keshlanaveradi.
    '/**': { headers: { 'cache-control': 'no-store, must-revalidate' } },
    '/_nuxt/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },

    '/test/play/**': { ssr: false },
    '/test/result/**': { ssr: false },
    '/pricing': { ssr: false },
    '/avtomaktab': { ssr: false },
    '/avtomaktab/**': { ssr: false },

    // Reklama havolasi → Google Play. Meta "Traffic" kampaniyasida play.google.com
    // manzilini to'g'ridan-to'g'ri qabul qilmaydi (u faqat Meta'da ro'yxatdan
    // o'tgan ilova bilan "App promotion"da ishlaydi), shuning uchun reklama shu
    // manzilga ishora qiladi va server darhol Play sahifasiga yo'naltiradi.
    // `referrer` — Play Console'ning "Acquisition" hisobotida manba ko'rinishi uchun.
    // App Link faqat /ilova uchun (AndroidManifest), bu manzilni ilova ushlamaydi.
    '/play': {
      redirect: {
        to: 'https://play.google.com/store/apps/details?id=uz.avtoprav.avtoprav&referrer=utm_source%3Dinstagram%26utm_medium%3Dcpc%26utm_campaign%3Dplay_2026_10',
        statusCode: 302,
      },
    },
  },

  hooks: {
    /**
     * Ochiq savol sahifalarining kirill nusxasi: /savollar/... → /kr/savollar/...
     * Sahifa fayli bitta, til manzildan olinadi (useSeoLang). Google uchun har
     * yozuv o'z manzilida bo'lishi kerak — cookie'dagi til botga ko'rinmaydi.
     */
    'pages:extend'(pages) {
      const kirill = pages
        .filter(p => p.path === '/savollar' || p.path.startsWith('/savollar/'))
        .map(p => ({ ...p, name: `kr-${String(p.name)}`, path: `/kr${p.path}` }))
      pages.push(...kirill)
    },
  },

  tailwindcss: {
    cssPath: '~/assets/css/main.css',
  },
})
