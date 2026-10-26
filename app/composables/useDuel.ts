// Bellashuv — onlayn raqib (yoki Avtoprav Robot) bilan bir xil savollar.
// Turlar backend'dagi DuelService::state() javobi bilan AYNAN mos.

export type DuelPhase =
  | 'searching' | 'waiting' | 'ready' | 'countdown' | 'playing'
  | 'waiting_opponent' | 'finished' | 'cancelled'

export interface DuelPlayerView {
  name: string
  avatar: string | null
  is_bot: boolean
  is_guest?: boolean
  bot_level: 'easy' | 'medium' | 'hard' | null
  trophies: number | null
  started: boolean
  answered: number
  correct: number
  marks: ('correct' | 'wrong')[]
  finished: boolean
  emote: string | null
  emote_ms?: number | null
}

/** O'yin paytidagi savol — id'si ataylab yo'q (u bilan to'g'ri javobni so'rab bo'lardi). */
export interface DuelQuestion {
  text: string
  image: string | null
  options: { id: number, text: string }[]
}

export interface DuelReviewItem {
  position: number
  question: (Omit<DuelQuestion, 'options'> & {
    id: number
    options: { id: number, text: string, is_correct: boolean }[]
    /** AI izoh — faqat Premium'ga keladi, aks holda null. */
    explanation_uz?: string | null
    explanation_kr?: string | null
  }) | null
  my_option_id: number | null
  my_correct: boolean
  my_time_ms: number
  opponent_correct: boolean
}

export interface DuelResult {
  result: 'win' | 'lose' | 'draw'
  trophies_delta: number
  trophies: number
  xp_awarded: number
  me: { correct: number, total_ms: number, showed_up?: boolean }
  opponent: { correct: number, total_ms: number, showed_up: boolean } | null
  /** true — bepul hisob: izohlar yuborilmagan, AI tugmasi o'rniga qulf. */
  explanations_locked?: boolean
  review: DuelReviewItem[]
}

export interface DuelState {
  id: number
  kind: 'random' | 'friend'
  status: 'searching' | 'waiting' | 'active' | 'finished' | 'cancelled'
  phase: DuelPhase
  code: string | null
  server_ms: number
  question_count: number
  seconds_per_question: number
  search: { started_ms: number, robot_after_ms: number } | null
  me: DuelPlayerView
  opponent: DuelPlayerView | null
  /** `question` "3-2-1" paytida null — u sanoq tugaganda beriladi. */
  turn: { position: number, served_ms: number, deadline_ms: number, question: DuelQuestion | null } | null
  result: DuelResult | null
}

export interface DuelSummary {
  trophies: number
  wins: number
  losses: number
  draws: number
  today: { used: number, limit: number | null }
  open_duel_id: number | null
  /** Ochiq do'st takliflari (waiting) va do'st o'ynab bo'lgan, navbati kelgan bellashuvlar (ready). */
  pending: {
    duel_id: number
    phase: 'waiting' | 'ready'
    code: string | null
    opponent: Pick<DuelPlayerView, 'name' | 'avatar' | 'is_bot' | 'is_guest' | 'bot_level' | 'trophies'> | null
  }[]
  settings: { questions: number, seconds_per_question: number, search_seconds: number, emotes: string[] }
  recent: {
    duel_id: number
    result: 'win' | 'lose' | 'draw'
    my_correct: number
    opponent_correct: number
    question_count: number
    trophies_delta: number
    opponent: Pick<DuelPlayerView, 'name' | 'avatar' | 'is_bot' | 'is_guest' | 'bot_level' | 'trophies'> | null
    finished_at: string | null
  }[]
}

export function useDuel() {
  const i18n = useI18n()

  /** "1:05" yoki "12,4 s" — natija ekrani uchun. */
  function formatMs(ms: number): string {
    const sec = Math.max(0, ms) / 1000
    if (sec < 60) return `${sec.toFixed(1).replace('.', ',')} s`
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    return `${m}:${String(s).padStart(2, '0')}`
  }

  function botLevelLabel(level: DuelPlayerView['bot_level']): string {
    if (level === 'easy') return i18n.t({ uz: 'Oson', kr: 'Осон' })
    if (level === 'hard') return i18n.t({ uz: 'Kuchli', kr: 'Кучли' })
    return i18n.t({ uz: 'O\'rta', kr: 'Ўрта' })
  }

  /** Ko'rsatiladigan ism: robot va mehmon nomi lotin/kirillga tarjima qilinadi. */
  function displayName(p?: Pick<DuelPlayerView, 'name' | 'is_bot' | 'is_guest'> | null): string {
    if (!p) return ''
    if (p.is_bot) return i18n.t({ uz: 'Avtoprav Robot', kr: 'Автоправ Робот' })
    if (p.is_guest) return i18n.t({ uz: 'Mehmon', kr: 'Меҳмон' })
    return p.name
  }

  function inviteUrl(code: string): string {
    const origin = import.meta.client ? window.location.origin : 'https://avtoprav.uz'
    return `${origin}/d/${code}`
  }

  /**
   * Taklifni ulashish: telefonda tizimning "Ulashish" oynasi, bo'lmasa
   * Telegram (Mini App ichida — Telegram'ning o'z oynasi orqali).
   */
  async function shareInvite(code: string): Promise<void> {
    const url = inviteUrl(code)
    const text = i18n.t({
      uz: 'Avtoprav\'da bellashamizmi? 10 ta YHQ savoli — kim ko\'p topadi?',
      kr: 'Автоправ\'да беллашамизми? 10 та ЙҲҚ саволи — ким кўп топади?',
    })

    const tg = (window as any).Telegram?.WebApp
    const tgShare = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
    if (tg?.initData && typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink(tgShare)
      return
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Avtoprav — Bellashuv', text, url })
        return
      }
      catch (e: any) {
        if (e?.name === 'AbortError') return
      }
    }
    window.open(tgShare, '_blank', 'noopener')
  }

  /** API xatosidan foydalanuvchiga ko'rsatiladigan matn. */
  function errorText(e: any, fallback: { uz: string, kr: string }): string {
    return e?.data?.message || i18n.t(fallback)
  }

  /**
   * Sessiya tayyor bo'lgach chaqiradi. Birinchi kirishda mehmon hisobi
   * hidratsiyadan KEYIN ochiladi (middleware/auth.ts) — undan oldin ketgan
   * so'rov 401 olib, sessiyani o'chirib yuborardi.
   */
  function onSession(fn: () => void) {
    const auth = useAuthStore()
    if (auth.token && auth.user) {
      fn()
      return
    }
    const stop = watch(() => !!(auth.token && auth.user), (ok) => {
      if (!ok) return
      stop()
      fn()
    })
  }

  return { formatMs, botLevelLabel, displayName, inviteUrl, shareInvite, errorText, onSession }
}
