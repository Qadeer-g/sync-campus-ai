import type { Lang } from './agent'

/* ----------------------------------------------------------------------------------------------
 * Urdu Voice Mode helpers. Pure functions only (no React, no storage, no network except the
 * optional HEAD request in voiceoverExists).
 *
 * 1) Urdu script -> Roman Urdu adapter.
 *    Browser speech recognition writes Urdu in Urdu script, but the local rule-based AI Campus Agent
 *    (lib/agent.ts) understands English and Roman Urdu keywords. toAgentText() maps the Urdu words
 *    the agent knows onto those keywords and hands the result to the unchanged agent. It is a
 *    word-list adapter, NOT general Urdu understanding: words it does not know are dropped, and the
 *    user can always edit the transcript before sending.
 *
 * 2) Voiceover manifest.
 *    A few predefined replies have real recordings (made by a person) in public/voiceovers/.
 *    See public/voiceovers/README.md. A recording is only ever offered for the exact predefined
 *    reply it belongs to, in Roman Urdu mode.
 * -------------------------------------------------------------------------------------------- */

export const hasUrduScript = (text: string) => /[\u0600-\u06ff]/.test(text)

/* ------------------------------------- Urdu -> Roman adapter ------------------------------------ */

// [roman/english keyword the agent understands ('' = drop the word), Urdu spellings recognisers commonly produce]
export const WORD_GROUPS: [string, string[]][] = [
  // questions
  ['kahan', ['کہاں', 'کہان']], ['kidhar', ['کدھر']], ['kaise', ['کیسے']], ['kya', ['کیا']], ['kaun', ['کون']], ['kyun', ['کیوں']],
  ['kaun se', ['کونسے']], ['kaun si', ['کونسی']], ['kaun sa', ['کونسا']], ['kitne', ['کتنے']], ['kitni', ['کتنی']], ['kitna', ['کتنا']],
  // small words
  ['hai', ['ہے', 'ھے']], ['hain', ['ہیں', 'ہین']], ['hoon', ['ہوں']], ['mera', ['میرا']], ['meri', ['میری']], ['mere', ['میرے']], ['mujhe', ['مجھے']],
  ['apna', ['اپنا']], ['apni', ['اپنی']], ['apne', ['اپنے']], ['aap', ['آپ']], ['tum', ['تم']], ['yeh', ['یہ']], ['woh', ['وہ']],
  ['ka', ['کا']], ['ki', ['کی']], ['ke', ['کے']], ['ko', ['کو']], ['se', ['سے']], ['mein', ['میں']], ['par', ['پر']], ['aur', ['اور']], ['ya', ['یا']],
  ['nahi', ['نہیں', 'نہی']], ['bhi', ['بھی']], ['sab', ['سب']], ['kuch', ['کچھ']], ['', ['علیکم']],
  // verbs / actions
  ['kholo', ['کھولو', 'کھولیں', 'کھولیے', 'کھولئے', 'کھول', 'کھولنا']], ['jao', ['جاؤ', 'جاو', 'جائیں', 'جانا']], ['dikhao', ['دکھاؤ', 'دکھاو', 'دکھائیں', 'دکھائیے', 'دکھا']],
  ['batao', ['بتاؤ', 'بتاو', 'بتائیں', 'بتائیے', 'بتائے', 'بتادو', 'بتا']], ['chahiye', ['چاہیے', 'چاہئے']], ['karun', ['کروں', 'کرون']], ['karna', ['کرنا']], ['karni', ['کرنی']],
  ['karein', ['کریں', 'کرین']], ['karo', ['کرو']], ['kar', ['کر']], ['sakte', ['سکتے']], ['sakta', ['سکتا']], ['sakti', ['سکتی']],
  ['lagaun', ['لگاؤں', 'لگاوں', 'لگاؤن', 'لگائوں']], ['lagana', ['لگانا']], ['lagani', ['لگانی']], ['lagao', ['لگاؤ', 'لگاو']], ['lagayein', ['لگائیں', 'لگایں']],
  ['darj', ['درج']], ['submit', ['جمع']], ['bhejna', ['بھیجنا']], ['bhejun', ['بھیجوں']], ['badalna', ['بدلنا', 'بدلوں']], ['badlo', ['بدلو']], ['tabdeel', ['تبدیل']],
  ['on', ['آن']], ['off', ['آف']], ['open', ['اوپن']],
  // Complaint Center
  ['complaint', ['کمپلینٹ', 'کمپلین', 'کمپلیںٹ']], ['complaints', ['کمپلینٹس']], ['shikayat', ['شکایت']], ['shikayatein', ['شکایات', 'شکایتیں']], ['ticket', ['ٹکٹ']],
  ['center', ['سینٹر', 'سنٹر']], ['page', ['پیج']], ['status', ['اسٹیٹس', 'سٹیٹس']], ['track', ['ٹریک']], ['pending', ['پینڈنگ']], ['update', ['اپڈیٹ']],
  // QR Attendance
  ['attendance', ['اٹینڈنس', 'اٹینڈینس', 'اٹنڈنس', 'اٹینڈس']], ['hazri', ['حاضری']], ['qr', ['کیوآر']], ['code', ['کوڈ']], ['scan', ['اسکین', 'سکین']], ['pin', ['پن']],
  ['teacher', ['ٹیچر']], ['ustad', ['استاد']], ['session', ['سیشن']], ['generate', ['جنریٹ']], ['regenerate', ['ریجنریٹ']], ['expired', ['ایکسپائر', 'ایکسپائرڈ']],
  ['wrong', ['غلط']], ['masla', ['مسئلہ', 'مسلہ']], ['camera', ['کیمرہ']], ['permission', ['اجازت']],
  // Academic Advisor
  ['advisor', ['ایڈوائزر']], ['academic', ['اکیڈمک']], ['marks', ['مارکس', 'نمبر', 'نمبرز', 'نمبروں']], ['grade', ['گریڈ']], ['grades', ['گریڈز']], ['result', ['رزلٹ']],
  ['subject', ['سبجیکٹ', 'مضمون']], ['subjects', ['سبجیکٹس', 'مضامین']], ['kamzor', ['کمزور']], ['weak', ['ویک']], ['study', ['اسٹڈی', 'سٹڈی']], ['plan', ['پلان']],
  ['parhna', ['پڑھنا']], ['parhun', ['پڑھوں']], ['padhai', ['پڑھائی']], ['score', ['اسکور']], ['overall', ['اوورآل']], ['percentage', ['پرسنٹیج', 'فیصد']],
  ['recommendations', ['سفارشات']], ['gpa', ['جیپیاے']],
  // Dashboard
  ['dashboard', ['ڈیشبورڈ']], ['home', ['ہوم']], ['summary', ['خلاصہ', 'سمری']],
  // Settings
  ['settings', ['سیٹنگز', 'سیٹنگس', 'سیٹنگ', 'ترتیبات']], ['profile', ['پروفائل']], ['theme', ['تھیم']], ['dark', ['ڈارک']], ['light', ['لائٹ']], ['mode', ['موڈ']],
  ['notifications', ['نوٹیفکیشن', 'نوٹیفیکیشن', 'نوٹیفکیشنز']], ['alerts', ['الرٹ', 'الرٹس']], ['reset', ['ریسیٹ', 'ریسٹ']], ['data', ['ڈیٹا']], ['demo', ['ڈیمو']],
  ['email', ['ایمیل']], ['phone', ['فون']], ['naam', ['نام']], ['password', ['پاسورڈ']],
  // out of scope topics (the agent politely declines these)
  ['fees', ['فیس', 'فیسیں']], ['map', ['نقشہ']], ['library', ['لائبریری']], ['hostel', ['ہاسٹل']], ['challan', ['چالان']],
  // greetings / meta
  ['salam', ['سلام']], ['hello', ['ہیلو']], ['hi', ['ہائی']], ['shukriya', ['شکریہ']], ['mehrbani', ['مہربانی']], ['madad', ['مدد']], ['help', ['ہیلپ']],
  ['urdu', ['اردو']], ['roman', ['رومن']], ['english', ['انگلش', 'انگریزی']], ['ai', ['اے آئی']],
]

// Multi-word spellings (checked first, longest first).
export const PHRASE_GROUPS: [string, string[]][] = [
  ['assalam o alaikum', ['السلام علیکم', 'اسلام علیکم', 'السلام و علیکم', 'السلام وعلیکم']],
  ['complaint center', ['کمپلینٹ سینٹر', 'کمپلین سینٹر']],
  ['kaise', ['کس طرح']], ['kaun se', ['کون سے']], ['kaun si', ['کون سی']], ['kaun sa', ['کون سا']],
  ['dashboard', ['ڈیش بورڈ']], ['qr', ['کیو آر']], ['gpa', ['جی پی اے']], ['cgpa', ['سی جی پی اے']], ['overall', ['اوور آل']], ['reset', ['ری سیٹ']],
  ['log out', ['لاگ آؤٹ', 'لاگ آوٹ']], ['log in', ['لاگ ان']], ['password', ['پاس ورڈ']], ['email', ['ای میل']],
  ['roman urdu', ['رومن اردو']], ['chatgpt', ['چیٹ جی پی ٹی']], ['subjects', ['سبجیکٹ س']],
]

function toMap(groups: [string, string[]][], what: string) {
  const map = new Map<string, string>()
  for (const [roman, variants] of groups)
    for (const v of variants) {
      const key = cleanUrdu(v) // compare the spelling AFTER normalisation, which is what matching uses
      if (map.has(key)) throw new Error(`Duplicate ${what} entry: ${v}`)
      map.set(key, roman)
    }
  return map
}
const NORM_WORDS = toMap(WORD_GROUPS, 'word')
const NORM_PHRASES = toMap(PHRASE_GROUPS, 'phrase')
const MAX_PHRASE_TOKENS = 4

/** Normalises Urdu spelling variants, removes diacritics / zero-width marks / punctuation, converts Urdu digits. */
export function cleanUrdu(text: string): string {
  return text
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ةۃۀ]/g, 'ہ')
    .replace(/ه/g, 'ہ')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[؟،؛۔٪!?.,;:()"'“”‘’«»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Urdu-script text -> Roman Urdu / English keywords. Latin words are kept; unknown Urdu words are dropped. */
export function urduToRoman(text: string): string {
  const tokens = cleanUrdu(text).split(' ').filter(Boolean)
  const out: string[] = []
  for (let i = 0; i < tokens.length; ) {
    let advanced = false
    for (let len = Math.min(MAX_PHRASE_TOKENS, tokens.length - i); len >= 2 && !advanced; len--) {
      const hit = NORM_PHRASES.get(tokens.slice(i, i + len).join(' '))
      if (hit !== undefined) {
        out.push(hit)
        i += len
        advanced = true
      }
    }
    if (advanced) continue
    const word = tokens[i++]
    const mapped = NORM_WORDS.get(word)
    out.push(mapped !== undefined ? mapped : hasUrduScript(word) ? '' : word)
  }
  return out.filter(Boolean).join(' ')
}

/**
 * The text actually handed to the local agent. Text without Urdu script is returned unchanged.
 * If nothing in an Urdu sentence is known, "?" is returned: the agent then replies with its normal
 * "I didn't understand" message and example questions (instead of a misleading "only Roman Urdu" one).
 */
export function toAgentText(input: string): string {
  if (!hasUrduScript(input)) return input
  return urduToRoman(input) || '?'
}

/* --------------------------------------- voiceover manifest ------------------------------------- */

export type Voiceover = { intent: string; file: string; title: string }

/** Folder (inside /public) that holds the recordings. */
export const VOICEOVER_FOLDER = '/voiceovers/'

/**
 * Recordings, one per predefined reply. Only replies whose text never changes with the user's data
 * belong here. To add one: record it, drop the file into public/voiceovers/ and add a line below.
 * To replace one: overwrite the file (keep the name). Nothing else needs to change.
 */
export const VOICEOVERS: Voiceover[] = [
  { intent: 'greeting', file: 'greeting.mp3', title: 'Greeting' },
  { intent: 'complaints.where', file: 'complaints-where.mp3', title: 'Where is the Complaint Center?' },
  { intent: 'attendance.where', file: 'attendance-where.mp3', title: 'Where is QR Attendance?' },
  { intent: 'settings.where', file: 'settings-where.mp3', title: 'Where are Settings?' },
  { intent: 'dashboard.where', file: 'dashboard-where.mp3', title: 'Where is the Dashboard?' },
]

/** The recording for a reply, if one is listed. Recordings are Urdu, so only Roman Urdu replies qualify. */
export function findVoiceover(intent: string, lang: Lang): Voiceover | null {
  if (lang !== 'ur') return null
  return VOICEOVERS.find((v) => v.intent === intent) ?? null
}

export const voiceoverUrl = (v: Voiceover) => VOICEOVER_FOLDER + v.file

const existsCache = new Map<string, Promise<boolean>>()

/**
 * Does the recording file actually exist? Lets the UI offer audio only when a real file is there, so
 * nothing is shown for recordings that have not been added yet. Uses a HEAD request (falls back to a
 * 1-byte GET if the server rejects HEAD) and requires an audio/video/octet-stream content type, so an
 * HTML "not found" page served with status 200 is not mistaken for audio.
 */
export function voiceoverExists(url: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const cached = existsCache.get(url)
  if (cached) return cached
  const check = async () => {
    try {
      let res = await fetchImpl(url, { method: 'HEAD' })
      if (res.status === 405 || res.status === 501) res = await fetchImpl(url, { method: 'GET', headers: { Range: 'bytes=0-0' } })
      if (!res.ok) return false
      const type = (res.headers.get('content-type') ?? '').toLowerCase()
      return type.startsWith('audio/') || type.startsWith('video/') || type.includes('octet-stream')
    } catch {
      return false
    }
  }
  const p = check()
  existsCache.set(url, p)
  return p
}

/** Test helper: forget cached existence results. */
export const clearVoiceoverCache = () => existsCache.clear()
