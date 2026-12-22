/**
 * Ochiq SEO sahifalari (/savollar va /kr/savollar) uchun til va meta.
 *
 * Bu sahifalarda til COOKIE'dan emas, MANZILDAN olinadi: Googlebot cookie
 * saqlamaydi, har yozuv o'z manzilida indekslanishi kerak. Ilovaning
 * qolgan qismidagi `useI18n` bunga tegmaydi.
 */
export const SEO_SITE = 'https://avtoprav.uz'

export type SeoLang = 'uz' | 'kr'

export function useSeoLang() {
  const route = useRoute()
  const lang = computed<SeoLang>(() => (route.path === '/kr' || route.path.startsWith('/kr/')) ? 'kr' : 'uz')

  /** Joriy yozuvdagi matn. */
  const t = (uz: string, kr: string) => (lang.value === 'kr' ? kr : uz)

  /** Obyektdan `${field}_uz` / `${field}_kr` — kirillchasi bo'sh bo'lsa lotinchasi. */
  const pick = (item: Record<string, any> | null | undefined, field: string): string => {
    if (!item) return ''
    return (lang.value === 'kr' ? item[`${field}_kr`] : item[`${field}_uz`]) || item[`${field}_uz`] || ''
  }

  /** Lotin manzilni joriy (yoki berilgan) yozuvga o'tkazadi: /savollar → /kr/savollar. */
  const to = (path: string, target: SeoLang = lang.value) => (target === 'kr' ? `/kr${path}` : path)

  /** Joriy sahifaning lotin manzili (/kr siz). */
  const basePath = computed(() => route.path.replace(/^\/kr(?=\/|$)/, '') || '/')

  return { lang, t, pick, to, basePath }
}

interface SeoPageOptions {
  /** Lotin manzil (/kr siz), masalan `/savollar/bilet/5`. */
  path: () => string
  title: () => string
  description: () => string
  image?: () => string | null | undefined
  /** schema.org obyektlari (BreadcrumbList, Quiz ...). */
  jsonLd?: () => Record<string, any>[]
}

/** Sarlavha, tavsif, canonical, hreflang, Open Graph va strukturali ma'lumot. */
export function useSeoPage(options: SeoPageOptions) {
  const { lang, to } = useSeoLang()

  const url = (target: SeoLang) => `${SEO_SITE}${to(options.path(), target)}`
  const image = () => options.image?.() || `${SEO_SITE}/icon-512.png`

  useSeoMeta({
    title: options.title,
    description: options.description,
    ogType: 'article',
    ogTitle: options.title,
    ogDescription: options.description,
    ogUrl: () => url(lang.value),
    ogImage: image,
    ogLocale: 'uz_UZ',
    twitterCard: 'summary_large_image',
    twitterTitle: options.title,
    twitterDescription: options.description,
    twitterImage: image,
  })

  useHead(() => ({
    htmlAttrs: { lang: lang.value === 'kr' ? 'uz-Cyrl' : 'uz' },
    link: [
      { key: 'canonical', rel: 'canonical', href: url(lang.value) },
      { key: 'alt-uz', rel: 'alternate', hreflang: 'uz', href: url('uz') },
      { key: 'alt-kr', rel: 'alternate', hreflang: 'uz-Cyrl', href: url('kr') },
      { key: 'alt-default', rel: 'alternate', hreflang: 'x-default', href: url('uz') },
    ],
    script: (options.jsonLd?.() ?? []).map((data, i) => ({
      key: `seo-ld-${i}`,
      type: 'application/ld+json',
      // `<` qochiriladi — savol matnida `</script>` bo'lsa ham teg yopilib qolmaydi.
      innerHTML: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c'),
    })),
  }))
}

/** Matnni meta-tavsif uzunligiga qisqartiradi (so'z o'rtasidan kesmaydi). */
export function seoClip(text: string, max = 155): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[\s,.;:–-]+$/, '')}…`
}

/** Variant harfi: imtihondagidek F1, F2, ... */
export function optionLabel(index: number): string {
  return `F${index + 1}`
}
