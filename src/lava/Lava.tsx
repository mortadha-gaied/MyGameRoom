import { useEffect, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  LayoutGrid,
  Settings,
  Bot,
  Users,
  Play,
  Plus,
  Link2,
  PawPrint,
  BookOpen,
  Palette,
  ChartNoAxesColumn,
  ChevronRight,
  Eye,
  EyeOff,
  Shuffle,
  Lock,
  Timer,
  Heart,
  Trophy,
  Check,
  X,
  History,
  Volume2,
  VolumeX,
  Lightbulb,
  Flag,
  ShieldAlert,
  Handshake,
  Cloud,
} from 'lucide-react'
import { Language, t } from '../i18n'
import { Lobby } from '../pages/Lobby'
import { l, nameOf } from './labels'
import { alphabet, base, glyphs, pick, pool, allowed, visible } from './words'
import {
  canHelp,
  lives,
  other,
  round,
  target,
  finished,
  id,
  sides,
  type Match,
  type Side,
} from './engine'
import { Pet } from './Pet'
import { Scene } from './Scene'
import { Panel, PetChoice } from './Panels'
import { useLava, type Controls } from './useLava'
import './lava.css'
type Props = { c: Controls; s: Match }
function Tools({ c }: { c: Controls }) {
  const list = [
    c.s
      ? {
          name: t('settings.sound'),
          Icon: c.skin.sound ? Volume2 : VolumeX,
          run: () => c.stylePet({ sound: !c.skin.sound }),
        }
      : { name: l('petLook'), Icon: PawPrint, run: () => c.open('pet') },
    { name: l('theme'), Icon: Palette, run: () => c.open('theme') },
    { name: t('common.help'), Icon: BookOpen, run: () => c.open('rules') },
    c.s
      ? { name: t('numbers.history'), Icon: History, run: () => c.open('history') }
      : { name: t('common.stats'), Icon: ChartNoAxesColumn, run: () => c.open('stats') },
  ]
  if (c.s)
    list.push({
      name: t('common.leave'),
      Icon: Flag,
      run: () => (c.s?.verified ? c.home() : c.open('exit')),
    })
  return (
    <div className="lr-tools">
      {list.map(({ name, Icon, run }, i) => (
        <button key={i} type="button" title={name} aria-label={name} onClick={run}>
          <Icon />
          {!c.s && <span>{name}</span>}
        </button>
      ))}
    </div>
  )
}
function Menu({ c }: { c: Controls }) {
  return (
    <main className="lr-menu">
      <div className="lr-cover">
        <img src={import.meta.env.BASE_URL + 'lava.webp'} alt="" />
      </div>
      <section className="lr-stack">
        <h1>{t('home.lava')}</h1>
        <p>{l('tag')}</p>
        <button className="lr-action" onClick={() => c.open('solo')}>
          <Play fill="currentColor" />
          {t('numbers.practice')}
          <ChevronRight />
        </button>
        <div className="lr-row">
          <button className="lr-button" disabled={!c.online} onClick={() => c.open('host')}>
            <Plus />
            {t('lobby.create')}
          </button>
          <button className="lr-button" disabled={!c.online} onClick={() => c.open('join')}>
            <Link2 />
            {t('lobby.join')}
          </button>
        </div>
        {!c.online && <p>{t('connection.required')}</p>}
        <button className="lr-button" onClick={() => c.open('ai')}>
          <Bot />
          {t('common.ai')}
          <ChevronRight />
        </button>
        <button className="lr-button" onClick={() => c.open('local')}>
          <Users />
          {t('four.local')}
          <ChevronRight />
        </button>
        <Tools c={c} />
      </section>
    </main>
  )
}
function RulesStrip({ s }: { s: Match }) {
  const r = s.rules
  return (
    <div className="lr-tags">
      <span>{l('lang.' + r.lang)}</span>
      <span>{l('range', { min: r.min, max: r.max })}</span>
      <span>
        <Heart />
        {r.lives}
      </span>
      {r.category !== 'off' && <span>{l('categories.' + r.category)}</span>}
      {r.best > 1 && <span>{t('four.best', { count: r.best })}</span>}
      {r.timer > 0 && (
        <span>
          <Timer />
          {t('four.seconds', { count: r.timer })}
        </span>
      )}
      {r.hints && (
        <span>
          <Lightbulb />
          {l('hints')}
        </span>
      )}
    </div>
  )
}
function Secret({ c, s }: Props) {
  const me = s.people[s.me],
    r = s.rules
  const [word, input] = useState(''),
    [look, change] = useState(me.look),
    [shown, show] = useState(true)
  const trimmed = word.trim(),
    valid = allowed(trimmed, r)
  const words = pool(r)
  return (
    <main className="lr-center lr-card lr-stack">
      <div className="lr-kicker">{nameOf(s, s.me)}</div>
      <h2>{l('choose')}</h2>
      <RulesStrip s={s} />
      {me.size ? (
        <>
          <Lock className="lr-symbol" />
          <h3>{t('numbers.ready')}</h3>
          <p role="status">{t('common.waiting', { name: nameOf(s, other(s.me)) })}</p>
        </>
      ) : (
        <>
          <p>{l('private')}</p>
          <PetChoice value={look} change={change} />
          <form
            className="lr-stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (valid) c.secret(trimmed, look)
            }}
          >
            <div className="lr-entry">
              <input
                autoComplete="off"
                spellCheck={false}
                maxLength={96}
                type={shown ? 'text' : 'password'}
                dir={r.lang === 'ar' ? 'rtl' : 'ltr'}
                lang={r.lang}
                value={word}
                autoCapitalize="off"
                onChange={(e) => input(e.target.value)}
                aria-label={l('input')}
                placeholder={l('input')}
              />
              <button
                type="button"
                aria-label={t(shown ? 'numbers.hide' : 'numbers.show')}
                onClick={() => show(!shown)}
              >
                {shown ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <p className={word && !valid ? 'lr-error' : ''}>
              {word && !valid ? l('bad', { min: r.min, max: r.max }) : l(r.lang)}
            </p>
            {r.category !== 'off' && <small>{l('categoryTip')}</small>}
            {!!r.timer && <small>{l('timer')}</small>}
            {words.length > 0 ? (
              <button
                type="button"
                className="lr-button"
                onClick={() => {
                  const others = words.filter((x) => x !== trimmed)
                  input(pick(others.length ? others : words))
                  show(true)
                }}
              >
                <Shuffle />
                {l('suggest')}
              </button>
            ) : (
              <small>{l('noWords')}</small>
            )}
            <button className="lr-action" disabled={!valid}>
              <Lock />
              {t('numbers.lock')}
            </button>
          </form>
        </>
      )}
    </main>
  )
}
function Clock({ end }: { end: number }) {
  const [time, set] = useState(Date.now)
  useEffect(() => {
    const h = setInterval(() => set(Date.now()), 200)
    return () => clearInterval(h)
  }, [])
  const n = Math.max(0, Math.ceil((end - time) / 1000))
  return (
    <span role="timer" className={'lr-count' + (n <= 5 ? ' urgent' : '')}>
      <Timer />
      {t('four.seconds', { count: n })}
    </span>
  )
}
function End({ s, c }: Props) {
  const local = s.mode === 'local',
    solo = s.mode === 'solo',
    draw = s.result === 'draw',
    won = local || s.result === s.me
  const message = draw
    ? t('results.draw')
    : local
      ? t('results.winner', { name: nameOf(s, s.result as Side) })
      : solo
        ? l(won ? 'solved' : 'fell')
        : t(won ? 'results.win' : 'results.loss')
  const Icon = draw ? Handshake : won ? Trophy : Cloud
  const mine = s.people[s.me].again,
    theirs = s.people[other(s.me)].again
  const action =
    s.mode === 'online'
      ? mine
        ? t('results.await')
        : theirs
          ? t('four.accept')
          : t(finished(s) ? 'results.request' : 'four.ready')
      : finished(s)
        ? t('results.rematch')
        : l('next')
  return (
    <div className="lr-end lr-stack">
      <h2 role="status">
        <Icon />
        {message}
      </h2>
      {!s.verified ? (
        <p>{t('numbers.verify')}</p>
      ) : (
        c.ready && (
          <>
            <div aria-label={l('answer')} className="lr-answers">
              {s.people.map((p, i) =>
                !p.word ? null : (
                  <div key={i}>
                    <small>{solo ? l('input') : nameOf(s, i ? 1 : 0)}</small>
                    <bdi dir={s.rules.lang === 'ar' ? 'rtl' : 'ltr'} lang={s.rules.lang}>
                      {p.word}
                    </bdi>
                  </div>
                )
              )}
            </div>
            {s.mode === 'online' && <small>{t('results.verified')}</small>}
            {c.connected ? (
              <button disabled={mine} className="lr-action" onClick={c.again}>
                {action}
              </button>
            ) : (
              <p>{t('connection.' + (c.status.reason || 'lost'))}</p>
            )}
            <div className="lr-row">
              <button className="lr-button" onClick={() => c.open('history')}>
                <History />
                {t('numbers.history')}
              </button>
              <button className="lr-button" onClick={c.home}>
                {t('common.lobby')}
              </button>
            </div>
          </>
        )
      )}
    </div>
  )
}
function Keyboard({ s, c }: { s: Match; c: Controls }) {
  const me = s.people[s.me],
    them = s.people[other(s.me)],
    r = s.rules
  const [choice, select] = useState('')
  const available = c.canPlay && !c.busy
  const letters = alphabet(r.lang)
  const order = r.lang === 'ar' ? 'rtl' : 'ltr'
  const last = me.guesses.at(-1)
  const cells = visible(them.size, me.guesses)
  const newly = last?.hits.map((h) => h[0]) ?? []
  const down = (x: string) =>
    !available || me.guesses.some((clue) => clue.letter === x) || me.removed.includes(x)
  const choiceOk = !!choice && !down(choice)
  useEffect(() => {
    const type = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || c.panel || !available) return
      const glyph = glyphs(e.key, r.lang)
      if (glyph.length === 1) {
        const letter = base(glyph[0])
        if (!down(letter)) {
          e.preventDefault()
          select(letter)
        }
      }
      if (e.key === 'Enter' && choiceOk && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        c.submit(choice)
      }
    }
    window.addEventListener('keydown', type)
    return () => window.removeEventListener('keydown', type)
  })
  return (
    <section className="lr-console">
      <div className="lr-line lr-feedback" role="status">
        <span className={last ? (last.hits.length ? 'hit' : 'miss') : ''}>
          {last ? last.hits.length ? <Check /> : <X /> : <PawPrint />}
          {last ? l(last.hits.length ? 'hit' : 'miss', { letter: last.letter }) : l('guess')}
        </span>
        <small>
          {l('lang.' + r.lang)}
          {r.category !== 'off' && <> · {l('categories.' + r.category)}</>}
        </small>
      </div>
      <div
        className={'lr-slots' + (cells.length > 10 ? ' lr-slot-long' : '')}
        dir={order}
        lang={r.lang}
        role="group"
        aria-label={l('word')}
        style={
          {
            '--n': Math.max(6, Math.min(10, cells.length)),
            '--total': cells.length,
            '--count': Math.ceil(cells.length / 2),
          } as CSSProperties
        }
      >
        {cells.map((letter, i) => (
          <span
            key={i}
            className={(letter ? 'known' : '') + (newly.includes(i) ? ' lr-new' : '')}
            aria-label={letter || l('hidden')}
          >
            {letter}
          </span>
        ))}
      </div>
      <div className="lr-keys" dir={order} lang={r.lang}>
        {letters.map((x) => {
          const clue = me.guesses.find((g) => g.letter === x),
            removed = me.removed.includes(x)
          const state = removed ? 'removed' : clue ? (clue.hits.length ? 'hit' : 'miss') : ''
          return (
            <button
              key={x}
              className={'lr-key ' + state}
              aria-pressed={choice === x}
              disabled={down(x)}
              aria-description={removed ? l('omitted') : clue ? l(state, { letter: x }) : undefined}
              onClick={() => select(x)}
            >
              {x}
              {clue && (clue.hits.length ? <Check /> : <X />)}
            </button>
          )
        })}
      </div>
      <div className="lr-row lr-submit">
        {r.hints && (
          <button
            className="lr-icon"
            aria-label={l('hint')}
            title={l('hint')}
            disabled={!canHelp(s, s.me) || c.busy}
            onClick={() => {
              select('')
              c.hint()
            }}
          >
            <Lightbulb />
          </button>
        )}
        <button className="lr-action" disabled={!choiceOk} onClick={() => c.submit(choice)}>
          {s.result !== null ? (
            s.verified ? (
              t('common.wait')
            ) : (
              t('numbers.verify')
            )
          ) : me.letter ? (
            <>
              <Lock />
              {t('numbers.locked')}
            </>
          ) : me.pending ? (
            t('common.wait')
          ) : choice ? (
            l('confirm', { letter: choice })
          ) : (
            t('common.confirm')
          )}
        </button>
      </div>
    </section>
  )
}
function Board({ s, c }: Props) {
  const [watch, set] = useState<Side>(s.me)
  const seats = s.mode === 'solo' ? ([0] as const) : sides
  const over = s.result !== null
  const shown = over && !c.ready ? s.me : watch
  return (
    <main className={'lr-game' + (s.mode === 'solo' ? ' lr-one' : '')}>
      <div className="lr-summary">
        <span>
          {over ? l('rounds', { count: round(s) - 1 }) : t('numbers.round', { round: round(s) })}
        </span>
        {s.rules.best > 1 && <span>{t('four.race', { count: target(s) })}</span>}
        {s.mode === 'online' && (
          <span>{t(s.people[s.me].letter ? 'connection.waiting' : 'connection.connected')}</span>
        )}
        {c.canPlay && !!c.deadline && <Clock end={c.deadline} />}
      </div>
      <section className="lr-players">
        {seats.map((i) => {
          const p = s.people[i],
            health = lives(s.rules, p.guesses)
          return (
            <button
              key={i}
              className={'lr-player' + (i === s.me ? ' mine' : '')}
              aria-pressed={shown === i}
              aria-label={l('watch', { name: nameOf(s, i) })}
              onClick={() => set(i)}
            >
              <span className="lr-portrait">
                <Pet look={p.look} />
                {s.mode !== 'solo' && i === s.me && (
                  <i>
                    <PawPrint />
                  </i>
                )}
              </span>
              <span className="lr-player-name">
                <bdi>{nameOf(s, i)}</bdi>
                <span className="lr-hearts" aria-label={l('lifeLabel', { count: health })}>
                  {Array.from({ length: s.rules.lives }, (_, j) => (
                    <Heart key={j} className={j < health ? 'live' : ''} />
                  ))}
                </span>
              </span>
              <strong aria-label={t('four.points', { count: s.score[i] })}>
                <Trophy />
                {s.score[i]}
              </strong>
            </button>
          )
        })}
      </section>
      <section className="lr-scenes">
        {seats.map((i) => {
          const p = s.people[i],
            last = p.guesses.at(-1)
          return (
            <div key={i} className={shown === i ? 'watch' : ''}>
              <Scene
                theme={c.skin.theme}
                look={p.look}
                max={s.rules.lives}
                left={lives(s.rules, p.guesses)}
                result={
                  !over || !s.verified
                    ? null
                    : s.result === 'draw'
                      ? 'draw'
                      : s.result === i
                        ? 'won'
                        : 'lost'
                }
                event={!last ? undefined : last.hits.length ? 'hit' : 'miss'}
                turn={p.guesses.length}
              />
            </div>
          )
        })}
      </section>
      <div className="lr-controls">
        {over && s.verified && c.ready ? (
          <End c={c} s={s} />
        ) : (
          <>
            <Keyboard key={c.turn} c={c} s={s} />
            <Tools c={c} />
          </>
        )}
      </div>
    </main>
  )
}
function MatchView({ s, c }: Props) {
  if (s.invalid)
    return (
      <main className="lr-center lr-card lr-stack">
        <ShieldAlert className="lr-symbol" />
        <h2>{t('results.invalid')}</h2>
        <p>{t('results.failed')}</p>
        <button className="lr-action" onClick={c.home}>
          {t('common.lobby')}
        </button>
      </main>
    )
  if (!c.connected && !s.verified)
    return (
      <main className="lr-center lr-card">
        <Lobby c={c} game={s} gameId="lava" />
      </main>
    )
  if (s.pass)
    return (
      <main className="lr-center lr-card lr-stack">
        <Lock className="lr-symbol" />
        <h2>{t('common.pass', { name: nameOf(s, s.me) })}</h2>
        <p>{t(!s.people[s.me].size ? 'numbers.secretNext' : 'numbers.guessNext')}</p>
        <button className="lr-action" onClick={c.pass}>
          {t('common.ready')}
        </button>
      </main>
    )
  if (!s.people[1].size || (s.mode !== 'solo' && !s.people[0].size)) return <Secret c={c} s={s} />
  return <Board c={c} s={s} />
}
export default function Lava() {
  const c = useLava(),
    s = c.s
  return (
    <div className={'app lr-app' + (c.still ? ' lr-still' : '') + (c.hidden ? ' lr-paused' : '')}>
      <header className="lr-top">
        {s ? (
          <button
            className="lr-icon"
            aria-label={t('common.back')}
            onClick={() =>
              s.invalid || s.verified || (s.mode === 'online' && !s.remote) ? c.home() : c.open('exit')
            }
          >
            <ArrowLeft />
          </button>
        ) : (
          <a className="lr-icon" href="./" aria-label={t('common.menu')}>
            <LayoutGrid />
          </a>
        )}
        <strong>{t(s ? 'home.lava' : 'home.title')}</strong>
        <Language />
        <button className="lr-icon" aria-label={t('common.settings')} onClick={() => c.open('settings')}>
          <Settings />
        </button>
      </header>
      {s ? <MatchView key={id(s)} s={s} c={c} /> : <Menu c={c} />}
      {c.panel && <Panel key={c.panel} c={c} />}
    </div>
  )
}
