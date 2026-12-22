/**
 * Savollar bazasi — ochiq /savollar sahifalari va sitemap manbasi.
 *
 * Butun baza backenddan (`/api/public/question-bank`, X-Ssr-Key bilan) soatiga
 * BIR MARTA olinadi va shu jarayon xotirasida turadi. Sahifalar backendga
 * alohida so'rov qilmaydi. Sabab: Googlebot 1400 ta sahifani qisqa vaqtda
 * aylanadi; har sahifa backendga so'rov bo'lsa, hammasi bitta (shu server)
 * IP'dan borib, backendning cheklovi (daqiqasiga 120) ularni 429 bilan qaytarardi.
 *
 * Muddati o'tsa eski nusxa darhol beriladi va yangisi fonda olinadi —
 * backend bir zum ishlamay qolsa ham sahifalar ochilaveradi.
 */

export interface BankOption { text_uz: string, text_kr: string, is_correct: boolean }

interface RawQuestion {
  id: number
  topic_id: number | null
  text_uz: string
  text_kr: string
  image: string | null
  explanation_uz: string | null
  explanation_kr: string | null
  options: BankOption[]
  updated_at: string | null
}

interface RawTopic {
  id: number
  name_uz: string
  name_kr: string
  description_uz: string | null
  description_kr: string | null
}

interface RawTicket { id: number, number: number, question_ids: number[] }

interface RawBank {
  generated_at: string
  topics: RawTopic[]
  tickets: RawTicket[]
  questions: RawQuestion[]
}

export interface BankQuestion extends RawQuestion {
  slug: string
  /** Savol qaysi biletda nechanchi bo'lib keladi. */
  tickets: { number: number, position: number }[]
}

export interface BankTopic extends RawTopic {
  slug: string
  question_ids: number[]
}

export interface QuestionBank {
  generatedAt: string
  topics: BankTopic[]
  topicById: Map<number, BankTopic>
  questions: BankQuestion[]
  questionById: Map<number, BankQuestion>
  /** Mavzusi biriktirilmagan savollar — ular ham o'zaro "oldingi/keyingi" bilan bog'lanadi. */
  untopicedIds: number[]
  tickets: RawTicket[]
  ticketByNumber: Map<number, RawTicket>
}

const TTL_MS = 60 * 60 * 1000
/** Olish muvaffaqiyatsiz bo'lsa eski nusxa bilan shuncha kutib qayta uriniladi. */
const RETRY_MS = 60 * 1000

let cached: { bank: QuestionBank, freshUntil: number } | null = null
let inflight: Promise<QuestionBank> | null = null

/**
 * URL uchun lotin slug. "O'zib ketish deb nimaga aytiladi?" → "ozib-ketish-deb-nimaga-aytiladi".
 * O'zbekcha tutuq belgilari (o' g' ʻ ’) harfni bo'lmasligi uchun OLDIN olib tashlanadi.
 */
export function seoSlug(text: string, max = 70): string {
  const slug = (text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036F]/g, '')
    .replace(/['`´ʻʼ‘’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  if (slug.length <= max) return slug || 'savol'
  const cut = slug.slice(0, max)
  const lastDash = cut.lastIndexOf('-')
  return (lastDash > 30 ? cut.slice(0, lastDash) : cut).replace(/-+$/, '')
}

function build(raw: RawBank): QuestionBank {
  const ticketRefs = new Map<number, { number: number, position: number }[]>()
  for (const t of raw.tickets) {
    t.question_ids.forEach((id, i) => {
      const list = ticketRefs.get(id) ?? []
      list.push({ number: t.number, position: i + 1 })
      ticketRefs.set(id, list)
    })
  }

  const questions: BankQuestion[] = raw.questions.map(q => ({
    ...q,
    slug: seoSlug(q.text_uz),
    tickets: ticketRefs.get(q.id) ?? [],
  }))
  const questionById = new Map(questions.map(q => [q.id, q]))

  const topics: BankTopic[] = raw.topics
    .map(t => ({
      ...t,
      slug: seoSlug(t.name_uz, 60),
      question_ids: questions.filter(q => q.topic_id === t.id).map(q => q.id),
    }))
    .filter(t => t.question_ids.length > 0)

  return {
    generatedAt: raw.generated_at,
    topics,
    topicById: new Map(topics.map(t => [t.id, t])),
    questions,
    questionById,
    untopicedIds: questions.filter(q => q.topic_id === null || !topics.some(t => t.id === q.topic_id)).map(q => q.id),
    tickets: raw.tickets,
    ticketByNumber: new Map(raw.tickets.map(t => [t.number, t])),
  }
}

async function load(): Promise<QuestionBank> {
  const config = useRuntimeConfig()
  const raw = await $fetch<RawBank>('/api/public/question-bank', {
    baseURL: config.public.apiBase,
    headers: { 'Accept': 'application/json', 'X-Ssr-Key': config.ssrApiKey },
    timeout: 30_000,
    retry: 1,
  })
  return build(raw)
}

export async function getQuestionBank(): Promise<QuestionBank> {
  if (cached && Date.now() < cached.freshUntil) return cached.bank

  if (!inflight) {
    inflight = load()
      .then((bank) => {
        cached = { bank, freshUntil: Date.now() + TTL_MS }
        return bank
      })
      .catch((err) => {
        // Eski nusxa bor bo'lsa, u bilan yana bir daqiqa ishlaymiz.
        if (cached) cached.freshUntil = Date.now() + RETRY_MS
        console.error('[question-bank] olib bo\'lmadi:', err?.statusCode ?? '', err?.message ?? err)
        throw err
      })
      .finally(() => { inflight = null })
  }

  if (cached) {
    inflight.catch(() => {})
    return cached.bank
  }

  try {
    return await inflight
  }
  catch {
    throw createError({ statusCode: 503, statusMessage: 'Question bank unavailable' })
  }
}

/** Ro'yxat va havolalar uchun qisqa ko'rinish (variantlarsiz). */
export function questionSummary(q: BankQuestion) {
  return { id: q.id, slug: q.slug, text_uz: q.text_uz, text_kr: q.text_kr, has_image: !!q.image }
}

/** Sahifada to'liq chiziladigan savol. */
export function questionFull(q: BankQuestion) {
  return {
    id: q.id,
    slug: q.slug,
    topic_id: q.topic_id,
    text_uz: q.text_uz,
    text_kr: q.text_kr,
    image: q.image,
    explanation_uz: q.explanation_uz,
    explanation_kr: q.explanation_kr,
    options: q.options,
    tickets: q.tickets,
    updated_at: q.updated_at,
  }
}

export function topicSummary(t: BankTopic) {
  return { id: t.id, slug: t.slug, name_uz: t.name_uz, name_kr: t.name_kr, count: t.question_ids.length }
}
