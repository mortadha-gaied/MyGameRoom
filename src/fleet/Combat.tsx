import { useEffect, useState } from 'react'
import {
  Trophy,
  HeartCrack,
  Ship as ShipIcon,
  Target,
  Radar,
  Bomb,
  Cog,
  MoveHorizontal,
  Zap,
  Timer,
  ShieldCheck,
} from 'lucide-react'
import { t } from '../i18n'
import { accuracy, duration, f, title, help, shipName, sailor } from './text'
import { Board } from './Board'
import { area, powers, other, coord, bombSize, type Kind, type Seat, type Action } from './rules'
import { legal, available, fresh, snapshots, targets, type Event, type Board as Ocean } from './engine'
import { type Match, seriesDone } from './protocol'
import { totals } from './stats'
import type { Controls } from './useFleet'

const icons = { fire: Target, radar: Radar, line: MoveHorizontal, bomb: Bomb, mine: Cog }
function hints(ocean: Ocean, n: number, easy: boolean) {
  const found = new Set<number>()
  for (const [key, m] of Object.entries(ocean.marks)) {
    if (m !== 'hit') continue
    const i = Number(key)
    for (const d of [1, -1, n, -n]) {
      const next = i + d
      if (next < 0 || next >= n * n || !fresh(ocean.marks[next])) continue
      if (Math.abs(d) === 1 && Math.floor(i / n) !== Math.floor(next / n)) continue
      const inline =
        ocean.marks[i - d] === 'hit' &&
        (Math.abs(d) === n || Math.floor((i - d) / n) === Math.floor(i / n))
      if (easy || inline) found.add(next)
    }
  }
  return [...found]
}

function Notice({ e, s, history = false }: { e: Event; s: Match; history?: boolean }) {
  const n = s.rules.size
  if (e.action.kind === 'mine') return f('notifications.placed')
  if (e.report.scan !== undefined)
    return f('notifications.radar', { at: coord(e.action.cell, n), count: e.report.scan })
  return (
    <span className="fc-reports">
      {e.report.shots.map((shot) => (
        <span key={shot.cell} className={shot.mark}>
          {f('notifications.' + shot.mark, { at: coord(shot.cell, n) })}
        </span>
      ))}
      {e.report.losses.map((loss) => (
        <strong key={loss.type}>{f('notifications.sunk', { ship: shipName(loss.type) })}</strong>
      ))}
      {history && e.winner === null && e.report.shots.some((x) => x.mark === 'mine') && (
        <b>{f('notifications.awarded', { name: sailor(s, other(e.side)) })}</b>
      )}
    </span>
  )
}
function Log({ s }: { s: Match }) {
  const log = s.game!.log
  return (
    <section className="fc-log" aria-label={f('history')}>
      <h3>{f('log')}</h3>
      <div tabIndex={0} key={log.length}>
        {!log.length ? (
          <p>{f('empty')}</p>
        ) : (
          [...log].reverse().map((e, i) => (
            <p key={i}>
              <b>
                {f('move', {
                  turn: log.length - i,
                  name: sailor(s, e.side),
                  ability: title(e.action.kind),
                })}
              </b>{' '}
              <Notice history s={s} e={e} />
            </p>
          ))
        )}
      </div>
    </section>
  )
}
export function Combat({ s, c }: { s: Match; c: Controls }) {
  const b = s.game!,
    me = s.me,
    rival = other(me),
    r = s.rules,
    n = r.size
  const last = b.log.at(-1)
  const myTurn = b.turn === me && !s.pending
  const meter = b.meters[me]
  const [kind, pick] = useState<Kind>('fire')
  const [selection, set] = useState<number[]>([])
  const [manual, view] = useState<Seat | null>(null)
  // A single visual replay per completed turn. Manual tabs and orders always take precedence.
  const [replay, show] = useState(!!last && last.action.kind !== 'mine')
  useEffect(() => {
    if (!replay) return
    const id = window.setTimeout(() => show(false), last?.report.scan !== undefined ? 1550 : 1050)
    return () => window.clearTimeout(id)
  }, [replay, last])
  const side = manual ?? (replay && last ? other(last.side) : myTurn ? rival : me)
  const own = side === me
  const board = b.boards[side]
  const correctView = own === (kind === 'mine')
  const cell = selection[0] ?? -1
  const a: Action = kind === 'bomb' ? { kind, cell, cells: selection } : { kind, cell }
  const preview = correctView ? area(a, n) : []
  const limit = Math.min(bombSize, targets(b, rival).length)
  const valid = myTurn && correctView && legal(b, me, a, s.fleets[me])
  const bad = kind !== 'bomb' && cell >= 0 && !valid && correctView
  const scans = own ? undefined : snapshots(b, me)
  const incoming = !!last && last.side === rival && last.report.shots.length > 0
  useEffect(() => {
    if (!incoming) return
    const panel = document.querySelector('.fc-active .fc-split')
    if (panel && panel.getBoundingClientRect().top < -100) panel.scrollIntoView({ block: 'start' })
  }, [incoming])
  const effect = last && last.action.kind !== 'mine' && other(last.side) === side ? last : undefined
  const cost = kind === 'fire' ? 0 : r.abilities[kind].cost
  function change(k: Kind) {
    pick(k)
    view(k === 'mine' ? me : rival)
    set([])
    const grid = document.querySelector('.fc-active .fc-grid')
    if (grid && grid.getBoundingClientRect().top < 40)
      window.scrollBy(0, grid.getBoundingClientRect().top - 110)
  }
  function select(i: number) {
    if (!myTurn || !correctView) return
    view(side)
    if (kind !== 'bomb') {
      set([i])
      return
    }
    if (board.marks[i]) return
    set((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : prev.length < limit ? [...prev, i] : prev
    )
  }
  const list: Kind[] = ['fire', ...powers.filter((k) => r.abilities[k].enabled)]
  return (
    <div className="fc-split">
      <section>
        <div className="fc-line">
          <h2>
            {s.pending
              ? f('notifications.resolving')
              : myTurn
                ? f('notifications.yours')
                : f('notifications.theirs', { name: sailor(s, rival) })}
          </h2>
          <strong>{f('notifications.turn', { count: b.log.length + 1 })}</strong>
          {!!r.timer && (
            <span>
              <Timer />
              {f('seconds', { count: c.time })}
            </span>
          )}
        </div>
        {last?.report.shots.some((x) => x.mark === 'mine') && (
          <div className="fc-bonus" role="status">
            {f('notifications.awarded', { name: sailor(s, other(last.side)) })}
          </div>
        )}
        {b.second && (
          <div className="fc-bonus" role="status">
            {f('notifications.second', { name: sailor(s, b.turn) })}
          </div>
        )}
        <div className="fc-switch">
          {([rival, me] as Seat[]).map((i) => (
            <button key={i} aria-pressed={side === i} onClick={() => view(i)}>
              {f(i === me ? 'mine' : 'enemy')}
              <ShipIcon />
              {r.types.length - b.boards[i].sunk.length}
            </button>
          ))}
        </div>
        <Board
          n={n}
          board={board}
          fleet={own ? s.fleets[me] : []}
          label={f(own ? 'mine' : 'enemy')}
          hints={
            myTurn && !own && r.difficulty !== 'Hard' ? hints(board, n, r.difficulty === 'Easy') : []
          }
          onPick={select}
          locked={!myTurn || !correctView}
          scans={scans}
          selected={correctView && kind !== 'bomb' ? cell : -1}
          preview={preview}
          bad={bad}
          event={effect}
          turn={b.log.length}
        />
        <div className="fc-key">
          <span>● {f('cell.miss')}</span>
          <span>✕ {f('cell.hit')}</span>
          <span>♨ {f('cell.sunk')}</span>
          {r.tactical && r.abilities.mine.enabled && (
            <span>
              <Cog />
              {title('mine')}
            </span>
          )}
          {scans && [...scans.values()].some((scan) => scan.stale) && <span>{f('old')}</span>}
        </div>
        <div className="fc-last" aria-live="polite">
          {last ? (
            <>
              <b>
                {incoming
                  ? f('notifications.incoming', { name: sailor(s, rival) })
                  : f('move', {
                      name: sailor(s, last.side),
                      turn: b.log.length,
                      ability: title(last.action.kind),
                    })}
              </b>{' '}
              <Notice e={last} s={s} />
            </>
          ) : (
            f('notifications.first')
          )}
        </div>
      </section>
      <section>
        {r.tactical && (
          <>
            <div className="fc-line powerline">
              <h3>{f('orders')}</h3>
              <strong dir="ltr" aria-label={f('energy', { value: meter.energy, max: r.capacity })}>
                <Zap />
                {f('fraction', { value: meter.energy, max: r.capacity })}
              </strong>
            </div>
            <div
              className="fc-powers"
              style={{ gridTemplateColumns: 'repeat(' + list.length + ',minmax(0,1fr))' }}
            >
              {list.map((k) => {
                const Icon = icons[k],
                  spec = k === 'fire' ? null : r.abilities[k]
                const left = k === 'fire' || !spec?.limit ? null : spec.limit - (meter.uses[k] || 0)
                const wait = k === 'fire' ? 0 : meter.cooldown[k] || 0
                return (
                  <button
                    key={k}
                    title={f('abilityTip', { name: title(k), hint: help(k) })}
                    aria-label={title(k)}
                    aria-pressed={kind === k}
                    disabled={!myTurn || !available(b, k, s.fleets[me])}
                    onClick={() => change(k)}
                  >
                    <Icon />
                    <span>{title(k)}</span>
                    <small>
                      {left === 0 ? (
                        f('used')
                      ) : wait ? (
                        f('cooling', { count: wait })
                      ) : (
                        <>
                          <Zap />
                          {spec?.cost ?? 0}
                          {left !== null && f('left', { count: left })}
                        </>
                      )}
                    </small>
                  </button>
                )
              })}
            </div>
          </>
        )}
        {myTurn ? (
          <div className={'fc-target' + (cell >= 0 ? ' armed' : '')}>
            <div className="fc-line">
              <strong>
                {cost ? f('abilityCost', { name: title(kind), cost }) : title(kind)}
                {kind === 'bomb' ? (
                  <bdi dir="auto">{f('selection', { value: selection.length, max: limit })}</bdi>
                ) : cell >= 0 ? (
                  <bdi dir="ltr">{coord(cell, n)}</bdi>
                ) : null}
              </strong>
              {(cell >= 0 || kind !== 'fire') && (
                <button onClick={() => change('fire')}>{t('common.cancel')}</button>
              )}
            </div>
            <p className={'fc-note' + (bad ? ' fc-warn' : '')}>
              {!correctView
                ? f(own ? 'aim' : 'place')
                : bad
                  ? f('bad', { hint: help(kind) })
                  : help(kind)}
            </p>
            <button className="fc-main" disabled={!valid} onClick={() => c.order(a)}>
              <Target />
              {f('confirm.' + kind)}
            </button>
          </div>
        ) : (
          <div className="fc-wait" role="status">
            <i />
            {s.pending
              ? f('notifications.awaiting')
              : f('notifications.selecting', { name: sailor(s, rival) })}
          </div>
        )}
        <Log s={s} />
      </section>
    </div>
  )
}
export function Summary({ s, c }: { s: Match; c: Controls }) {
  const b = s.game!,
    winner = b.winner!,
    local = s.mode === 'local',
    win = local || winner === s.me,
    done = seriesDone(s)
  const [side, view] = useState<Seat>(other(winner))
  const stats = totals(b, side)
  const values = [
    [t('statistics.duration'), duration(s.ended - s.started)],
    [t('fleetClash.shots'), stats.shots],
    [t('fleetClash.hits'), stats.hits],
    [t('fleetClash.accuracy'), accuracy(stats.shots, stats.hits)],
    [t('fleetClash.sunk'), stats.ships],
    [f('usedPowers'), stats.used],
  ]
  const online = s.mode === 'online'
  return (
    <div className="fc-split fc-results">
      <section>
        <div className={'outcome ' + (win ? 'success' : 'fail')}>
          {win ? <Trophy /> : <HeartCrack />}
          <h2>
            {local
              ? t('results.winner', { name: sailor(s, winner) })
              : win
                ? t('fleetClash.victory')
                : t('fleetClash.defeat')}
          </h2>
        </div>
        {s.rules.bestOf > 1 && (
          <p className="fc-note">
            {done ? f('series') : f('bestOf', { count: s.rules.bestOf })} ·{' '}
            <bdi dir="ltr">
              {f('score', { first: sailor(s, 0), second: sailor(s, 1), a: s.wins[0], b: s.wins[1] })}
            </bdi>
          </p>
        )}
        {online && (
          <div className="fc-ok">
            <ShieldCheck />
            {t('fleetClash.verified')}
          </div>
        )}
        <div className="fc-switch">
          {s.names.map((_, i) => (
            <button key={i} aria-pressed={side === i} onClick={() => view(i as Seat)}>
              {sailor(s, i as Seat)}
            </button>
          ))}
        </div>
        <Board
          n={s.rules.size}
          board={b.boards[side]}
          fleet={s.fleets[side]}
          label={f('reveal')}
          scans={snapshots(b, other(side))}
          event={side === other(winner) ? b.log.at(-1) : undefined}
          turn={b.log.length}
        />
      </section>
      <section>
        <h3>{f('report', { name: sailor(s, side) })}</h3>
        <div className="fc-stats">
          {values.map(([key, value]) => (
            <div key={key}>
              <span>{key}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <Log s={s} />
        {online && !c.connected ? (
          <p className="fc-note">{t('connection.' + (c.status.reason || 'lost'))}</p>
        ) : (
          <button className="fc-main" disabled={s.again[s.me]} onClick={c.again}>
            {s.again[s.me]
              ? t('results.await')
              : !done
                ? t('fleetClash.next')
                : online
                  ? s.again[other(s.me)]
                    ? t('results.accept')
                    : t('results.request')
                  : t('results.rematch')}
          </button>
        )}
        <button className="fc-wide" onClick={c.home}>
          {t('common.lobby')}
        </button>
      </section>
    </div>
  )
}
