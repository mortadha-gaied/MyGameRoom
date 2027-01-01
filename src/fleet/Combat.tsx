import { useState } from 'react'
import {
  Trophy,
  HeartCrack,
  Ship as ShipIcon,
  Target,
  ScanLine,
  Satellite,
  ShieldPlus,
  Shield,
  Rocket,
  Focus,
  RotateCw,
  Zap,
  Timer,
  ShieldCheck,
} from 'lucide-react'
import { Board } from './Board'
import {
  area,
  labels,
  powers,
  defense,
  help,
  other,
  coord,
  ships,
  sections,
  type Kind,
  type Seat,
} from './rules'
import { legal, available, fresh, type Event, type Board as Ocean } from './engine'
import { type Match, seriesDone } from './protocol'
import { accuracy, totals, duration } from './stats'
import type { Controls } from './useFleet'

const icons = {
  fire: Target,
  sonar: ScanLine,
  torpedo: Rocket,
  cluster: Focus,
  drone: Satellite,
  shield: Shield,
  repair: ShieldPlus,
}
const short = {
  fire: 'Attack',
  sonar: 'Sonar',
  torpedo: 'Torpedo',
  cluster: 'Cluster',
  shield: 'Shield',
  drone: 'Drone',
  repair: 'Repair',
}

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

function message(e: Event, n: number) {
  const a = e.action
  const at = coord(a.cell, n)
  if (a.kind === 'shield') return 'Energy shield activated'
  if (a.kind === 'repair') return 'Repaired ' + at
  if (a.kind === 'sonar') return 'Sonar at ' + at + ' · ' + e.report.scan + ' intact sections'
  if (a.kind === 'drone')
    return (
      'Drone · ' +
      (a.vertical ? 'column ' + at[0] : 'row ' + at.slice(1)) +
      ' · ' +
      (e.report.scan ? 'Contact' : 'Clear')
    )
  return (
    e.report.shots.map((x) => coord(x.cell, n) + ' ' + x.mark).join(', ') +
    e.report.losses.map((l) => ' · ' + ships[l.type].name + ' sunk').join('')
  )
}
function Log({ s }: { s: Match }) {
  const log = s.game!.log
  return (
    <section className="fc-log" aria-label="Battle history">
      <h3>Battle log</h3>
      <div tabIndex={0} key={log.length}>
        {!log.length ? (
          <p>Awaiting first order</p>
        ) : (
          [...log].reverse().map((e, i) => (
            <p key={i}>
              <b>
                {log.length - i} · {s.names[e.side]}
              </b>{' '}
              {message(e, s.rules.size)}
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
    size = r.size
  const [kind, pick] = useState<Kind>('fire')
  const [mine, view] = useState(false)
  const [cell, select] = useState(-1)
  const [vertical, rotate] = useState(false)
  const myTurn = b.turn === me && !s.pending
  const m = b.meters[me]
  const side = mine ? me : rival
  const board = b.boards[side]
  const a = { kind, cell, vertical }
  const selected =
    kind === 'shield' ? s.fleets[me].find((ship) => sections(ship, size).includes(cell)) : undefined
  const preview = selected ? sections(selected, size) : area(a, size)
  const allowed = myTurn && legal(b, me, a, s.fleets[me])
  const last = b.log.at(-1)
  const showLast = last && (defense(last.action.kind) ? last.side : other(last.side)) === side
  function change(k: Kind) {
    pick(k)
    view(defense(k))
    select(-1)
    const grid = document.querySelector('.fc-active .fc-grid')
    if (grid && grid.getBoundingClientRect().top < 40)
      window.scrollBy(0, grid.getBoundingClientRect().top - 110)
  }
  const list: Kind[] = r.tactical ? ['fire', ...powers.filter((k) => r.abilities[k].enabled)] : ['fire']
  return (
    <div className="fc-split">
      <section>
        <div className="fc-line">
          <h2>{s.pending ? 'Resolving…' : myTurn ? 'Your turn' : s.names[rival] + '’s turn'}</h2>
          <strong>Turn {b.log.length + 1}</strong>
          {!!r.timer && (
            <span>
              <Timer />
              {c.time}s
            </span>
          )}
        </div>
        <div className="fc-switch">
          {([rival, me] as Seat[]).map((t) => (
            <button
              key={t}
              aria-pressed={side === t}
              onClick={() => {
                view(t === me)
                select(-1)
                if (defense(kind) && t !== me) pick('fire')
              }}
            >
              {t === me ? 'My fleet' : 'Enemy waters'}
              <ShipIcon />
              {r.types.length - b.boards[t].sunk.length}
            </button>
          ))}
        </div>
        <Board
          n={size}
          board={board}
          fleet={mine ? s.fleets[me] : []}
          label={mine ? 'My fleet' : 'Enemy waters'}
          hints={
            myTurn && !mine && r.difficulty !== 'Hard' ? hints(board, size, r.difficulty === 'Easy') : []
          }
          onPick={select}
          locked={!myTurn || mine !== defense(kind)}
          selected={cell}
          preview={preview.length ? preview : cell < 0 ? [] : [cell]}
          bad={cell >= 0 && !allowed}
          event={showLast ? last : undefined}
          turn={b.log.length}
        />
        <div className="fc-key">
          <span>● Miss</span>
          <span>✕ Hit</span>
          <span>♨ Sunk</span>
          {r.tactical && (
            <>
              <span>◇ Blocked</span>
              <span>+ Repair</span>
            </>
          )}
        </div>
        {board.shield && <p className="fc-note">Shield active · {board.shield.ttl} enemy turns left</p>}
        <div className="fc-last" aria-live="polite">
          {last ? (
            <>
              <b>{s.names[last.side]} · </b>
              {message(last, size)}
            </>
          ) : (
            'Fleets ready. First turn chosen at random.'
          )}
        </div>
      </section>
      <section>
        {r.tactical && (
          <div className="fc-line powerline">
            <h3>Orders</h3>
            <strong>
              <Zap />
              {m.energy} / {r.capacity}
            </strong>
          </div>
        )}
        {r.tactical && (
          <div className="fc-powers">
            {list.map((k) => {
              const Icon = icons[k],
                spec = k === 'fire' ? null : r.abilities[k]
              const left = k === 'fire' || !spec?.limit ? null : spec.limit - (m.uses[k] || 0)
              const cooldown = k === 'fire' ? 0 : m.cooldown[k] || 0
              const disabled =
                !myTurn ||
                !available(b, k) ||
                (k === 'shield' && !!b.boards[me].shield) ||
                (k === 'repair' && !Object.values(b.boards[me].marks).includes('hit'))
              return (
                <button
                  key={k}
                  title={labels[k] + ' · ' + help[k]}
                  aria-label={labels[k]}
                  aria-pressed={kind === k}
                  disabled={disabled}
                  onClick={() => change(k)}
                >
                  <Icon />
                  <span>{short[k]}</span>
                  <small>
                    {left === 0 ? (
                      'Used'
                    ) : cooldown ? (
                      cooldown + ' turn' + (cooldown === 1 ? '' : 's')
                    ) : (
                      <>
                        <Zap />
                        {spec?.cost ?? 0}
                        {left !== null ? ' · ' + left + ' left' : ''}
                      </>
                    )}
                  </small>
                </button>
              )
            })}
          </div>
        )}
        {myTurn ? (
          <div className={'fc-target' + (cell >= 0 ? ' armed' : '')}>
            <div className="fc-line">
              <strong>
                {labels[kind]}
                {cell >= 0 ? ' · ' + coord(cell, size) : ''}
              </strong>
              {(kind === 'torpedo' || kind === 'drone') && (
                <button onClick={() => rotate(!vertical)}>
                  <RotateCw />
                  {vertical ? 'Vertical' : 'Horizontal'}
                </button>
              )}
            </div>
            <p className={'fc-note ' + (cell >= 0 && !allowed ? 'fc-warn' : '')}>
              {mine !== defense(kind)
                ? 'Switch to enemy waters to aim.'
                : cell >= 0 && !allowed
                  ? 'Invalid target. ' + help[kind]
                  : help[kind]}
            </p>
            <button className="fc-main" disabled={!allowed} onClick={() => c.order(a)}>
              <Target />
              Confirm {short[kind].toLowerCase()}
            </button>
          </div>
        ) : (
          <div className="fc-wait" role="status">
            <i />
            {s.pending ? 'Awaiting report' : 'Waiting for ' + s.names[rival]}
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
  const [side, view] = useState<Seat>(local ? 0 : s.me)
  const stats = totals(b, side)
  const values = [
    ['Duration', duration(s.ended - s.started)],
    ['Shots', stats.shots],
    ['Hits', stats.hits],
    ['Accuracy', accuracy(stats.shots, stats.hits)],
    ['Ships sunk', stats.ships],
    ['Powers used', stats.used],
  ]
  const online = s.mode === 'online'
  return (
    <div className="fc-split fc-results">
      <section>
        <div className={'outcome ' + (win ? 'success' : 'fail')}>
          {win ? <Trophy /> : <HeartCrack />}
          <h2>{local ? s.names[winner] + ' wins' : win ? 'Victory' : 'Defeat'}</h2>
        </div>
        {s.rules.bestOf > 1 && (
          <p className="fc-note">
            {done ? 'Series complete' : 'Best of ' + s.rules.bestOf} · {s.names[0]} {s.wins[0]} –{' '}
            {s.wins[1]} {s.names[1]}
          </p>
        )}
        {online && (
          <div className="fc-ok">
            <ShieldCheck />
            Fleets and actions verified
          </div>
        )}
        <div className="fc-switch">
          {s.names.map((name, i) => (
            <button key={i} aria-pressed={side === i} onClick={() => view(i as Seat)}>
              {name}
            </button>
          ))}
        </div>
        <Board n={s.rules.size} board={b.boards[side]} fleet={s.fleets[side]} label="Revealed fleet" />
      </section>
      <section>
        <h3>{s.names[side]} · Battle report</h3>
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
          <p className="fc-note">{c.status.reason || 'Room disconnected'}</p>
        ) : (
          <button className="fc-main" disabled={s.again[s.me]} onClick={c.again}>
            {s.again[s.me]
              ? 'Waiting for rival…'
              : !done
                ? 'Next battle'
                : online
                  ? s.again[other(s.me)]
                    ? 'Accept rematch'
                    : 'Request rematch'
                  : 'Rematch'}
          </button>
        )}
        <button className="fc-wide" onClick={c.home}>
          Return to lobby
        </button>
      </section>
    </div>
  )
}
