import { createRoot } from 'react-dom/client'
import { useGame } from './hooks/useGame'
import { Home } from './pages/Home'
import { Play } from './pages/Play'
import { Panel } from './components/Panel'
import { Hub } from './Hub'
import { t, useLocale, languages } from './i18n'
import { lazy, Suspense, useLayoutEffect } from 'react'
import '@fontsource-variable/space-grotesk'
import '@fontsource/press-start-2p/latin.css'
import './styles.css'
import './hub.css'
import './arena.css'
const Penalty = lazy(() => import('./penalty/Penalty'))
const Lava = lazy(() => import('./lava/Lava'))
const Four = lazy(() => import('./four/Four'))
const Fleet = lazy(() => import('./fleet/Fleet'))

function Digit() {
  const c = useGame()
  return (
    <div className={'app ' + c.prefs.theme + (c.higher ? ' higher' : '')}>
      <div className="sky" aria-hidden="true" />
      {c.game ? <Play c={c} g={c.game} /> : <Home c={c} />}
      {c.panel && <Panel key={c.panel} panel={c.panel} c={c} />}
    </div>
  )
}
const params = new URLSearchParams(location.search)
const route = params.get('game') || (params.has('room') ? 'digit' : 'hub')
function App() {
  const locale = useLocale()
  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = languages[locale].language.direction
    const manifest = locale === 'en' ? 'manifest.webmanifest' : 'manifest-' + locale + '.webmanifest'
    document
      .querySelector('link[rel=manifest]')
      ?.setAttribute('href', import.meta.env.BASE_URL + manifest)
    document.title = ['fleet', 'digit', 'higher', 'four', 'lava', 'penalty'].includes(route)
      ? t('home.page', { game: t('home.' + route), app: t('home.title') })
      : t('home.title')
    document.querySelector('meta[name=description]')?.setAttribute('content', t('home.description'))
  }, [locale])
  return route === 'digit' || route === 'higher' ? (
    <Digit />
  ) : route === 'penalty' ? (
    <Suspense fallback={<div className="fleet-loading">{t('home.penalty')}</div>}>
      <Penalty />
    </Suspense>
  ) : route === 'lava' ? (
    <Suspense fallback={<div className="fleet-loading">{t('home.lava')}</div>}>
      <Lava />
    </Suspense>
  ) : route === 'four' ? (
    <Suspense fallback={<div className="fleet-loading">{t('home.four')}</div>}>
      <Four />
    </Suspense>
  ) : route === 'fleet' ? (
    <Suspense fallback={<div className="fleet-loading">{t('home.fleet')}</div>}>
      <Fleet />
    </Suspense>
  ) : (
    <Hub />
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
