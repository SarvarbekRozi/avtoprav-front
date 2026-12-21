/**
 * O'zbekiston telefon raqami maydoni. `+998` maydon oldida DOIM ko'rinib
 * turadi, odam faqat qolgan 9 ta raqamni yozadi.
 *
 * Qoida backend bilan bir xil (App\Support\UzPhone).
 */

/**
 * Yozilgan matndan faqat raqamlarni qoldiradi (`998` siz).
 *
 * `998` faqat raqam TO'LIQ (12 ta) bo'lganda olib tashlanadi — nusxalab
 * qo'yilgan yoki brauzer to'ldirgan holat. Undan oldin olib bo'lmaydi:
 * "99 812 34 56" ham haqiqiy raqamning boshi. Ortiqcha raqam jimgina
 * kesilmaydi, aks holda odam xato raqamni sezmay saqlab qo'yardi.
 */
export function uzPhoneDigits(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 12)
  return digits.length === 12 && digits.startsWith('998') ? digits.slice(3) : digits
}

/** `901234567` → `90 123 45 67` (yozilayotgan paytda ham ishlaydi). */
export function formatUzPhone(input: string): string {
  const d = uzPhoneDigits(input)
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7)].filter(Boolean).join(' ')
}

/** To'g'ri raqam bo'lsa `+998901234567`, aks holda `null`. */
export function toUzPhone(input: string): string | null {
  const digits = uzPhoneDigits(input)
  return /^[2-9]\d{8}$/.test(digits) ? `+998${digits}` : null
}
