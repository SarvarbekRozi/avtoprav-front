/**
 * Sitemap — har bir savol, bilet va mavzu sahifasi lotin va kirill
 * yozuvida, `hreflang` juftligi bilan.
 *
 * Ilgari `public/sitemap.xml` qo'lda yozilgan edi va unda /tickets, /topics
 * kabi faqat kirgandan keyin ko'rinadigan sahifalar bor edi — Google ularda
 * hech qanday matn topmasdi.
 */
const SITE = 'https://avtoprav.uz'

/** Savol bazasiga bog'liq bo'lmagan ochiq sahifalar. */
const STATIC_PAGES: { path: string, priority: string, changefreq: string }[] = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/belgilar', priority: '0.8', changefreq: 'monthly' },
  { path: '/avtomaktablar', priority: '0.6', changefreq: 'monthly' },
  { path: '/pricing', priority: '0.5', changefreq: 'monthly' },
]

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Ikkala yozuvdagi manzil va ular orasidagi hreflang havolalari. */
function pair(path: string, priority: string, changefreq: string, lastmod?: string | null): string {
  const uz = `${SITE}${path}`
  const kr = `${SITE}/kr${path}`
  const alternates = [
    `<xhtml:link rel="alternate" hreflang="uz" href="${escapeXml(uz)}"/>`,
    `<xhtml:link rel="alternate" hreflang="uz-Cyrl" href="${escapeXml(kr)}"/>`,
    `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(uz)}"/>`,
  ].join('')
  const mod = lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''

  return [uz, kr]
    .map(loc => `<url><loc>${escapeXml(loc)}</loc>${mod}<changefreq>${changefreq}</changefreq><priority>${priority}</priority>${alternates}</url>`)
    .join('\n')
}

export default defineEventHandler(async (event) => {
  let bank: QuestionBank
  try {
    bank = await getQuestionBank()
  }
  catch {
    // Yarim sitemap bergandan ko'ra Google keyinroq qayta so'ragani yaxshi.
    setResponseHeader(event, 'Retry-After', 600)
    throw createError({ statusCode: 503, statusMessage: 'Sitemap temporarily unavailable' })
  }

  const urls: string[] = STATIC_PAGES.map(p =>
    `<url><loc>${SITE}${p.path}</loc><changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`)

  urls.push(pair('/savollar', '0.9', 'weekly'))
  for (const t of bank.tickets) urls.push(pair(`/savollar/bilet/${t.number}`, '0.8', 'monthly'))
  for (const t of bank.topics) urls.push(pair(`/savollar/mavzu/${t.id}-${t.slug}`, '0.8', 'monthly'))
  for (const q of bank.questions) urls.push(pair(`/savollar/${q.id}-${q.slug}`, '0.7', 'monthly', q.updated_at))

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`
})
