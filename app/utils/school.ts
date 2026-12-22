/**
 * Avtomaktab kabineti (`/avtomaktab`): API turlari va mayda yordamchilar.
 * Shakllar backenddagi App\Http\Controllers\Api\SchoolController bilan mos.
 */

export interface SchoolTariff {
  id: number
  seats: number
  days: number
  /** Butun paket narxi, tiyinda. */
  amount: number
  is_popular: boolean
}

export interface SchoolSeats { total: number, used: number, left: number }

export interface SchoolPackage {
  id: number
  seats: number
  used: number
  days: number
  /** `null` — admin qo'lda bergan (sinov yoki naqd to'lov). */
  amount: number | null
  activated_at: string | null
}

export interface SchoolCabinet {
  school: { id: number, name: string, phone: string | null, is_demo?: boolean }
  seats: SchoolSeats
  /** Kartaga o'tkazilgan, admin hali tasdiqlamagan to'lov. */
  pending_order: { id: number, amount: number, seats: number, created_at: string } | null
  packages: SchoolPackage[]
}

export interface SchoolStudentRow {
  id: number
  full_name: string
  login: string
  group: string | null
  is_active: boolean
  premium_until: string | null
  added_at: string
  tests: number
  exams: number
  exams_passed: number
  last_active_at: string | null
  accuracy: number | null
  readiness: number
}

export interface StudentCredentials {
  id: number
  full_name: string
  login: string
  password: string
  group: string | null
}

/** Bir so'rovda qo'shiladigan o'quvchilar (backenddagi ADD_LIMIT bilan bir xil). */
export const SCHOOL_ADD_LIMIT = 25

/** Backenddagi NAME_REGEX bilan bir xil. */
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} '‘’ʻʼ`.-]*$/u

/** Tiyin → "1 500 000". Bo'sh joy uzilmaydi — narx ikki qatorga bo'linmasin. */
export function formatSum(tiyin: number): string {
  return String(Math.round(tiyin / 100)).replace(/\B(?=(\d{3})+$)/g, '\u00A0')
}

/** ISO → "05.01.2027". */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
}

/** Bugundan necha kun oldin (kalendar bo'yicha); sana yo'q bo'lsa `null`. */
export function daysAgo(iso: string | null | undefined): number | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  return Math.round((today.getTime() - d.getTime()) / 86_400_000)
}

/**
 * Nusxalab qo'yilgan ro'yxatdan ismlarni ajratadi: har qatorda bitta ism.
 * Word/Excel ro'yxatidagi tartib raqami ("1.", "12)", "3<tab>") olib tashlanadi.
 */
export function parseStudentNames(text: string): { names: string[], invalid: string[] } {
  const names: string[] = []
  const invalid: string[] = []
  for (const line of text.split(/\r?\n/)) {
    const name = line.replace(/^\s*(?:\d+\s*[.)\t-]|\d+\s+)\s*/, '').replace(/\s+/g, ' ').trim()
    if (!name) continue
    if (name.length >= 2 && name.length <= 60 && NAME_RE.test(name)) names.push(name)
    else invalid.push(name)
  }
  return { names, invalid }
}

/** Tayyorlik foizi rangi — CSS o'zgaruvchi nomi. 0% neytral: hali boshlamagan. */
export function readinessTone(percent: number): 'ok' | 'warn' | 'danger' | 'none' {
  if (percent <= 0) return 'none'
  if (percent >= 70) return 'ok'
  return percent >= 35 ? 'warn' : 'danger'
}

/** Backend xabari; validatsiya bo'lsa birinchi aniq xato. */
export function apiErrorMessage(e: any, fallback: string): string {
  const errors = e?.data?.errors
  const first = errors && (Object.values(errors)[0] as string[] | undefined)?.[0]
  return first || e?.data?.message || fallback
}
