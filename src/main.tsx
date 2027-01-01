import { createRoot } from 'react-dom/client'
import { useGame } from './hooks/useGame'
import { Home } from './pages/Home'
import { Play } from './pages/Play'
import { Panel } from './components/Panel'
import '@fontsource-variable/space-grotesk'
import '@fontsource/press-start-2p/latin.css'
import './styles.css'

function App() {
  const c = useGame()
  return (
    <div className={'app ' + c.prefs.theme}>
      <div className="sky" aria-hidden="true" />
      {c.game ? <Play c={c} g={c.game} /> : <Home c={c} />}
      {c.panel && <Panel key={c.panel} panel={c.panel} c={c} />}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'sw.js')
      .catch(() => console.warn('Offline installation unavailable.'))
  )
}
