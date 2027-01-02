import { useState, type CSSProperties } from 'react'
import {
  Star,
  Search,
  Check,
  ChevronRight,
  ArrowLeft,
  MapPin,
  Play,
  Link2,
  Plus,
  Users,
  Bot,
  Target,
  Trophy,
  Shirt as ShirtIcon,
  Shield,
  UserRound,
  BookOpen,
} from 'lucide-react'
import { t } from '../i18n'
import { validCode } from '../multiplayer/protocol'
import { pastedCode } from '../utils/invitation'
import { clubs, findClub, ground, countries, type Team } from './teams'
import { formats, type Setup } from './engine'
import { Badge, Model, Shirt } from './Player'
import { tr, format } from './labels'
import type { Controls } from './usePenalty'
export function palette(team: Team): CSSProperties {
  return { '--home': team.primary, '--away': team.secondary } as CSSProperties
}
type Props = { c: Controls }
export function Menu({ c }: Props) {
  return (
    <main className="pd-menu">
      <div className="pd-hero">
        <img src={import.meta.env.BASE_URL + 'penalty.webp'} alt="" />
        <div>
          <h1>{t('home.penalty')}</h1>
          <p>{tr('tag')}</p>
        </div>
      </div>
      <div className="pd-options">
        <button className="pd-action" disabled={!c.online} onClick={() => c.setup('online')}>
          <Plus />
          {t('lobby.create')}
          <ChevronRight />
        </button>
        <button className="pd-btn" disabled={!c.online} onClick={() => c.setup('online', true)}>
          <Link2 />
          {t('lobby.join')}
        </button>
        {!c.online && <p>{t('connection.required')}</p>}
        <button className="pd-btn" onClick={() => c.setup('ai')}>
          <Bot />
          {t('common.ai')}
        </button>
        <button className="pd-btn" onClick={() => c.setup('local')}>
          <Users />
          {t('four.local')}
        </button>
        <button className="pd-btn" onClick={() => c.setup('practice')}>
          <Target />
          {tr('practice')}
        </button>
      </div>
      <div className="pd-shortcuts">
        <button onClick={() => c.open('stadium')}>
          <MapPin />
          {tr('stadium')}
        </button>
        <button onClick={() => c.open('help')}>
          <BookOpen />
          {t('common.help')}
        </button>
        <button onClick={() => c.open('stats')}>
          <Trophy />
          {t('common.stats')}
        </button>
      </div>
    </main>
  )
}
const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
export function SetupScreen({ c, initial }: { c: Controls; initial: Setup }) {
  const [cfg, set] = useState(initial)
  const [stage, go] = useState<'club' | 'opponent' | 'rules'>('club')
  const [country, filter] = useState('')
  const [query, search] = useState('')
  const [fav, only] = useState(false)
  const [keeper, swap] = useState(false)
  const local = cfg.mode === 'local',
    online = cfg.mode === 'online',
    practice = cfg.mode === 'practice'
  const patch = (v: Partial<Setup>) => set({ ...cfg, ...v })
  const rules = (v: Partial<Setup['rules']>) => set({ ...cfg, rules: { ...cfg.rules, ...v } })
  const side = stage === 'opponent' ? 'opponent' : 'club',
    team = findClub(cfg[side])!
  const starred = c.style.favorites
  const list = clubs.filter(
    (t) =>
      (!country || t.country === country) &&
      (!fav || starred.includes(t.id)) &&
      normalize(t.name + ' ' + t.id + ' ' + tr('countries.' + t.country)).includes(normalize(query))
  )
  const ok = (!online || c.online) && (!cfg.guest || validCode(cfg.code))
  function change(stage: 'club' | 'opponent' | 'rules') {
    search('')
    filter('')
    only(false)
    swap(false)
    go(stage)
  }
  if (stage !== 'rules')
    return (
      <main className="pd-pick" style={palette(team)}>
        <div className="pd-preview" style={{ backgroundImage: 'url(' + ground(c.style.theme) + ')' }}>
          <div key={team.id + keeper} className="pd-figure">
            <Model team={team} keeper={keeper} alt={stage === 'opponent'} />
          </div>
          <div className="pd-team-detail">
            <small>
              {stage === 'opponent'
                ? local
                  ? t('common.p2')
                  : tr('rival')
                : local
                  ? t('common.p1')
                  : tr('choose')}
            </small>
            <Badge team={team} />
            <h2 dir="auto">{team.name}</h2>
            <div className="pd-kit-select">
              {[false, true].map((g, i) => (
                <button key={i} aria-pressed={keeper === g} onClick={() => swap(g)}>
                  {g ? <Shield /> : <ShirtIcon />}
                  {tr(g ? 'keeper' : 'field')}
                </button>
              ))}
            </div>
          </div>
        </div>
        <section className="pd-directory">
          <div className="pd-search">
            <label>
              <Search />
              <input
                type="search"
                value={query}
                aria-label={tr('search')}
                placeholder={tr('search')}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <select value={country} onChange={(e) => filter(e.target.value)} aria-label={tr('country')}>
              <option value="">{tr('all')}</option>
              {countries.map((k) => (
                <option key={k} value={k}>
                  {tr('countries.' + k)}
                </option>
              ))}
            </select>
            <button
              className="pd-icon"
              aria-label={tr('favorites')}
              aria-pressed={fav}
              onClick={() => only(!fav)}
            >
              <Star />
            </button>
          </div>
          <div className="pd-catalog" key={country + query + fav}>
            {!list.length && <p>{tr('empty')}</p>}
            {countries.map((k) => {
              const teams = list.filter((t) => t.country === k)
              if (!teams.length) return null
              return (
                <section key={k}>
                  <h3>{tr('countries.' + k)}</h3>
                  <div className="pd-team-grid">
                    {teams.map((b) => (
                      <div
                        className={'pd-club' + (team.id === b.id ? ' chosen' : '')}
                        key={b.id}
                        style={palette(b)}
                      >
                        <button
                          data-club={b.id}
                          aria-label={b.name}
                          aria-pressed={team.id === b.id}
                          onClick={() => patch({ [side]: b.id })}
                        >
                          <Badge team={b} />
                          <span dir="auto">{b.name}</span>
                          <Shirt team={b} />
                        </button>
                        <button
                          className="pd-fav"
                          aria-pressed={starred.includes(b.id)}
                          aria-label={tr('favorite', { team: b.name })}
                          onClick={() =>
                            c.customize({
                              favorites: starred.includes(b.id)
                                ? starred.filter((x) => x !== b.id)
                                : [...starred, b.id],
                            })
                          }
                        >
                          <Star />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        </section>
        <div className="pd-pick-end">
          <button
            className="pd-icon"
            aria-label={t('common.cancel')}
            onClick={() => (stage === 'club' ? c.configure(null) : change('rules'))}
          >
            <ArrowLeft />
          </button>
          <button
            className="pd-action"
            onClick={() => change(stage === 'club' && local ? 'opponent' : 'rules')}
          >
            <Check />
            {tr('pick', { club: team.id })}
          </button>
        </div>
      </main>
    )
  return (
    <main className="pd-center">
      <form
        className="pd-stack pd-config"
        onSubmit={(e) => {
          e.preventDefault()
          if (ok) c.start(cfg)
        }}
      >
        <h2>
          {practice
            ? tr('practice')
            : online
              ? t(cfg.guest ? 'lobby.join' : 'lobby.create')
              : t(local ? 'four.local' : 'common.ai')}
        </h2>
        {cfg.guest && (
          <label>
            {t('lobby.code')}
            <input
              dir="ltr"
              className="code"
              maxLength={6}
              autoComplete="off"
              value={cfg.code}
              placeholder={t('lobby.example')}
              onPaste={(e) => {
                const code = pastedCode(e.clipboardData.getData('text'))
                if (code) {
                  patch({ code })
                  e.preventDefault()
                }
              }}
              onChange={(e) => patch({ code: e.target.value.toUpperCase().trim() })}
            />
            {cfg.code && !ok && <small>{t('lobby.invalid')}</small>}
          </label>
        )}
        <div className="pd-rows">
          {(['club', 'opponent'] as const).map((seat, i) => {
            if (i && online) return null
            const club = findClub(cfg[seat])!
            return (
              <div key={seat}>
                <button
                  type="button"
                  className="pd-team-edit"
                  style={palette(club)}
                  onClick={() => change(seat)}
                >
                  <Badge team={club} />
                  <span>
                    <small>{i ? (local ? t('common.p2') : tr('rival')) : tr('yourClub')}</small>
                    <b>{club.id}</b>
                  </span>
                  <ChevronRight />
                </button>
                {(local || !i) && (
                  <label className="pd-name">
                    <UserRound />
                    <input
                      maxLength={18}
                      aria-label={t(i ? 'common.p2' : 'common.p1')}
                      value={i ? cfg.rival : cfg.name}
                      placeholder={t(local ? (i ? 'common.p2' : 'common.p1') : 'common.optional')}
                      onChange={(e) => patch({ [i ? 'rival' : 'name']: e.target.value })}
                    />
                  </label>
                )}
              </div>
            )
          })}
        </div>
        {cfg.mode === 'ai' && (
          <>
            <h3>{tr('level')}</h3>
            <div className="pd-switch">
              {(['Easy', 'Medium', 'Hard'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-pressed={cfg.level === level}
                  onClick={() => patch({ level })}
                >
                  {t('common.' + level)}
                </button>
              ))}
            </div>
          </>
        )}
        {practice && <p>{tr('practiceHint')}</p>}
        {!cfg.guest && (
          <>
            <h3>{tr('length')}</h3>
            <div className="pd-switch">
              {formats.map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={cfg.rules.kicks === k}
                  onClick={() => rules({ kicks: k })}
                >
                  {format(k)}
                </button>
              ))}
            </div>
            {!practice && (
              <div className="pd-switch">
                {[false, true].map((series, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={cfg.rules.series === series}
                    onClick={() => rules({ series })}
                  >
                    {series ? t('four.best', { count: 3 }) : tr('single')}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <button type="button" className="pd-venue" onClick={() => c.open('stadium')}>
          <img alt="" src={ground(c.style.theme)} />
          <span>{tr('venues.' + c.style.theme)}</span>
          <ChevronRight />
        </button>
        <button disabled={!ok} className="pd-action">
          <Play fill="currentColor" />
          {online ? t(cfg.guest ? 'lobby.join' : 'lobby.create') : t('common.start')}
        </button>
      </form>
    </main>
  )
}
