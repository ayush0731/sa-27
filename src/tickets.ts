/** What the ticket watch last found. Written by scripts/ticket-watch.mjs, shown on the board. */
export interface TicketNews {
  /** waiting: no date yet. dated: a date is announced. open: people can buy, register or enter a ballot now. */
  status: 'waiting' | 'dated' | 'open'
  /** YYYY-MM-DD the next sale opens, when announced. */
  date: string | null
  summary: string
  source: { title: string; url: string } | null
  checkedAt: number
  /** Alert key to the last time that state was seen, so one announcement gives one notification. */
  alerted: Record<string, number>
}

export const TICKET_SITE = 'https://tickets.cricketworldcup.com/'
const DAY = 86_400_000

const isDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
const isWebUrl = (v: unknown): v is string => typeof v === 'string' && /^https?:\/\//.test(v)

/** Returns null for anything malformed. */
export function readTicketNews(raw: unknown): TicketNews | null {
  const n = raw as TicketNews | null
  if (!n || !['waiting', 'dated', 'open'].includes(n.status)) return null
  if (typeof n.summary !== 'string' || !Number.isFinite(n.checkedAt)) return null
  if (n.date !== null && !isDate(n.date)) return null
  if (n.source !== null && !(isWebUrl(n.source?.url) && typeof n.source.title === 'string')) return null
  return { ...n, alerted: n.alerted ?? {} }
}

/** Turns the model's answer into news. It may only cite a page that the search returned. */
export function toNews(
  answer: { status?: unknown; date?: unknown; summary?: unknown; source?: unknown },
  results: { title: string; url: string }[], now: number,
): Omit<TicketNews, 'alerted'> {
  const hit = results[Number(answer.source) - 1]
  const source = hit && isWebUrl(hit.url) ? { title: hit.title, url: hit.url } : null
  const today = new Date(now).toISOString().slice(0, 10)
  const date = isDate(answer.date) ? answer.date : null
  const upcoming = date !== null && date >= today
  const status = !source ? 'waiting'
    : answer.status === 'open' ? 'open'
    : answer.status === 'dated' && upcoming ? 'dated' : 'waiting'
  const summary = typeof answer.summary === 'string' ? answer.summary.trim().slice(0, 300) : ''
  if (!summary) throw new Error('The model gave no summary')
  return { status, date: status === 'waiting' ? null : date, summary, source, checkedAt: now }
}

/** The state worth a notification, if any. A state that vanishes for a week may alert again. */
export function alertFor(news: Omit<TicketNews, 'alerted'>, before: Record<string, number>) {
  const now = news.checkedAt
  const alerted = Object.fromEntries(Object.entries(before).filter(([, seen]) => now - seen < 7 * DAY))
  const soon = news.status === 'dated' && Date.parse(`${news.date}T00:00:00Z`) - now < DAY
  const key = news.status === 'waiting' ? null
    : news.status === 'open' ? 'open' : `${soon ? 'soon' : 'dated'}:${news.date}`
  const title = key === null || key in alerted ? null
    : news.status === 'open' ? 'World Cup tickets look open. Go now!'
    : soon ? 'World Cup tickets open within a day' : `World Cup ticket date: ${news.date}`
  if (key) alerted[key] = now
  return { title, alerted }
}
