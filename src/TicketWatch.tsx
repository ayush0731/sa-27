import { useEffect, useState } from 'react'
import { longDate } from './dates'
import { readTicketNews, TICKET_SITE, type TicketNews } from './tickets'

const NEWS_URL = 'https://raw.githubusercontent.com/ayush0731/sa-27/ticket-data/tickets.json'
const HOUR = 3_600_000

function ago(ms: number) {
  const hours = Math.floor(ms / HOUR)
  if (hours < 1) return 'less than an hour ago'
  if (hours < 48) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  return `${Math.floor(hours / 24)} days ago`
}

export function TicketWatch() {
  const [news, setNews] = useState<TicketNews | null | 'loading'>('loading')
  useEffect(() => {
    const stop = new AbortController()
    const load = () =>
      fetch(NEWS_URL, { signal: stop.signal })
        .then(async (res) => setNews(res.ok ? readTicketNews(await res.json()) : null))
        .catch(() => { if (!stop.signal.aborted) setNews((n) => (n === 'loading' ? null : n)) })
    // An installed app stays open for days, so look again whenever it comes back into view.
    const onShow = () => { if (!document.hidden) void load() }
    void load()
    document.addEventListener('visibilitychange', onShow)
    return () => { stop.abort(); document.removeEventListener('visibilitychange', onShow) }
  }, [])

  const known = news === 'loading' ? null : news
  const age = known ? Date.now() - known.checkedAt : 0
  return (
    <section className="tickets" data-status={known?.status ?? 'waiting'} aria-label="Ticket news">
      <div>
        <h2>
          {known?.status === 'open' ? 'Tickets look open. Go now!'
            : known?.status === 'dated' ? `Tickets open ${longDate(known.date!)}`
            : known ? 'No ticket date yet' : 'Ticket news'}
        </h2>
        <p>{known ? known.summary : news === 'loading' ? 'Checking...' : 'No update available. Check the official site.'}</p>
        {known && (
          <p className="hint">
            {known.source && <><a href={known.source.url} target="_blank" rel="noreferrer">Source</a>. </>}
            Checked {ago(age)}.{age > 12 * HOUR && ' The checker may have stopped, so look yourself.'}
          </p>
        )}
      </div>
      <a className={known?.status === 'open' ? 'button primary' : 'button'} href={TICKET_SITE} target="_blank" rel="noreferrer">Official tickets</a>
    </section>
  )
}
