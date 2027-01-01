import { createRoot } from 'react-dom/client'
import { useGame } from './hooks/useGame'
import { Home } from './pages/Home'
import { Play } from './pages/Play'
import { Panel } from './components/Panel'
import { Hub } from './Hub'
import { lazy, Suspense } from 'react'
import '@fontsource-variable/space-grotesk'
import '@fontsource/press-start-2p/latin.css'
import './styles.css'
import './hub.css'
const Fleet = lazy(() => import('./fleet/Fleet'))

function Digit() {
  const c = useGame()
  return (
    <div className={'app ' + c.prefs.theme}>
      <div className="sky" aria-hidden="true" />
      {c.game ? <Play c={c} g={c.game} /> : <Home c={c} />}
      {c.panel && <Panel key={c.panel} panel={c.panel} c={c} />}
    </div>
  )
}
const params = new URLSearchParams(location.search)
const route = params.get('game') || (params.has('room') ? 'digit' : 'hub')
document.title =
  route === 'fleet'
    ? 'Fleet Clash · Game Room'
    : route === 'digit'
      ? 'Digit Duel · Game Room'
      : 'Game Room'
createRoot(document.getElementById('root')!).render(
  route === 'digit' ? (
    <Digit />
  ) : route === 'fleet' ? (
    <Suspense fallback={<div className="fleet-loading">Fleet Clash</div>}>
      <Fleet />
    </Suspense>
  ) : (
    <Hub />
  )
)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'sw.js')
      .catch(() => console.warn('Offline installation unavailable.'))
  )
}
