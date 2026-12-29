import '@fontsource-variable/big-shoulders/wght.css'
import '@fontsource-variable/instrument-sans/wght.css'
import './styles.css'
import { StrictMode, useEffect, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Home } from './pages/Home'
import { Itinerary } from './pages/Itinerary'
import { Money } from './pages/Money'
import { Pending } from './pages/Pending'
import { Setup } from './pages/Setup'
import { useSaveFailed, useTrip } from './store'
import { IncomingDialog, SyncDialog, useIncoming } from './Sync'
import { Toast } from './ui'

// Icon paths sit on a 24 by 24 grid.
const PAGES = [
  { path: '#/', label: 'Board', icon: 'M3 5h18v11H3zM12 5v11M8 20v-4M16 20v-4', Page: Home },
  { path: '#/money', label: 'Money', icon: 'M7 5h10M7 9h10M7 5h3a4 4 0 0 1 0 8H7l7 7', Page: Money },
  { path: '#/pending', label: 'Pending', icon: 'M4 6l2 2 3-4M4 16l2 2 3-4M13 7h7M13 17h7', Page: Pending },
  { path: '#/itinerary', label: 'Itinerary', icon: 'M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', Page: Itinerary },
]

// Hash routes work on any static host without server rewrites.
const useHash = () =>
  useSyncExternalStore(
    (l) => { window.addEventListener('hashchange', l); return () => window.removeEventListener('hashchange', l) },
    () => location.hash,
  )

function App() {
  const trip = useTrip()
  const saveFailed = useSaveFailed()
  const hash = useHash()
  const [syncing, setSyncing] = useState(false)
  const [incoming, setIncoming] = useIncoming()
  const { path, label, Page } = PAGES.find((p) => p.path === hash) ?? PAGES[0]!
  const ready = trip.people.a!.name !== '' && trip.people.b!.name !== ''

  useEffect(() => {
    document.title = `${label} | SA27`
    window.scrollTo(0, 0)
  }, [label, ready])

  return (
    <>
      {saveFailed && (
        <p className="save-failed" role="alert">
          This browser could not save your last change. Download a backup from Sync before closing this page.
        </p>
      )}
      {ready ? (
        <>
          <header className="bar">
            <a className="brand" href="#/">SA27</a>
            <nav aria-label="Pages">
              {PAGES.map((p) => (
                <a key={p.path} href={p.path} aria-current={p.path === path ? 'page' : undefined}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={p.icon} /></svg>
                  {p.label}
                </a>
              ))}
            </nav>
            <button type="button" onClick={() => setSyncing(true)}>Sync</button>
          </header>
          <main><Page trip={trip} /></main>
        </>
      ) : <Setup trip={trip} />}
      {syncing && (
        <SyncDialog
          trip={trip}
          onClose={() => setSyncing(false)}
          onIncoming={(t) => { setSyncing(false); setIncoming(t) }}
        />
      )}
      {incoming && <IncomingDialog incoming={incoming} onClose={() => setIncoming(null)} />}
      <Toast />
    </>
  )
}

// Ask the browser not to evict the trip when storage runs low.
navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
