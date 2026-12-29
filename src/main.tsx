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

const PAGES = [
  { path: '#/', label: 'Board', Page: Home },
  { path: '#/money', label: 'Money', Page: Money },
  { path: '#/pending', label: 'Pending', Page: Pending },
  { path: '#/itinerary', label: 'Itinerary', Page: Itinerary },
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
  }, [label])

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
                <a key={p.path} href={p.path} aria-current={p.path === path ? 'page' : undefined}>{p.label}</a>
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
