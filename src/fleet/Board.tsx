import { f, sailor, shipName } from './text'
import { t } from '../i18n'
import { useState, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { RotateCw, Shuffle, Undo2, Check, Bomb, Cog, X, Flame, LocateFixed } from 'lucide-react'
import { ships, sections, coord, fits, randomFleet, validFleet, type Ship } from './rules'
import { type Board as Ocean, type Event } from './engine'
import type { Match } from './protocol'
import type { Controls } from './useFleet'
import { options } from './ai'

export function Vessel({ type }: { type: number }) {
  const width = ships[type].length * 32
  const sub = type === 2,
    fast = type === 5
  return (
    <svg
      className="vessel"
      aria-hidden="true"
      viewBox={'0 0 ' + width + ' 32'}
      preserveAspectRatio="none"
    >
      <path
        fill="#04192d"
        stroke="#04192d"
        strokeWidth="3"
        strokeLinejoin="round"
        d={
          sub
            ? 'M3 16 Q10 1 76 6 Q107 16 76 26 Q10 31 3 16'
            : 'M5 5 H' +
              (width - 27) +
              ' L' +
              (width - 6) +
              ' 13 L' +
              (width - 3) +
              ' 16 L' +
              (width - 6) +
              ' 19 L' +
              (width - 27) +
              ' 27 H5L3 21V11Z'
        }
      />
      <path
        fill="currentColor"
        d={
          sub
            ? 'M3 16 Q10 1 76 6 Q107 16 76 26 Q10 31 3 16'
            : fast
              ? 'M3 3 L60 16 L3 29 L9 16Z'
              : 'M5 5 H' + (width - 27) + 'L' + (width - 3) + ' 16L' + (width - 27) + ' 27H5Z'
        }
      />
      <path fill="#ffffffa3" d={'M6 6H' + (width - 28) + 'l12 6H6Z'} />
      <path fill="#061f38" opacity=".44" d={'M6 20H' + (width - 15) + 'l-12 6H6Z'} />
      <path
        fill="#214467"
        d={'M10 10 H' + (width - 20) + 'L' + (width - 12) + ' 16L' + (width - 20) + ' 22H10Z'}
      />
      {sub ? (
        <>
          <path fill="#122c4a" d="M14 3H20V29H14ZM42 12H57L61 16L57 20H42Z" />
          <circle cx="54" cy="16" r="4" fill="#54ebef" />
        </>
      ) : (
        <>
          <rect
            x={width * 0.36}
            y={8}
            width={width * 0.2}
            height="16"
            rx={3}
            fill="#244e72"
            stroke="#152944"
          />
          <rect x={width * 0.36 + 2} y={10} width={width * 0.2 - 4} height="8" fill="#adccdf" />
          <rect x={width * 0.56 - 5} y={10} width="3" height="12" fill="#06e6f6" />
          {Array.from({ length: type === 0 ? 3 : type === 1 ? 2 : 1 }, (_, i) => (
            <g transform={'translate(' + (width - 25 - 16 * i) + ' 16)'} key={i}>
              <circle r={6} fill="#9cbcd4" stroke="#1e3752" strokeWidth="2" />
              <path stroke="#f1faff" strokeWidth="2" d="M0 -2h11M0 2h11" />
            </g>
          ))}
          {type !== 5 && (
            <rect
              x={7}
              y="7"
              width={type === 1 ? 20 : 6}
              height={18}
              rx="1"
              fill={type === 3 ? '#37d9e8' : '#ff9e46'}
            />
          )}
          {type === 0 && <path fill="#d2e8fc" d="M22 10h8v12h-8zM36 10h8v12h-8z" />}
        </>
      )}
    </svg>
  )
}

interface Props {
  n: number
  fleet?: Ship[]
  board?: Ocean
  preview?: number[]
  bad?: boolean
  selected?: number
  label: string
  onPick?: (c: number) => void
  onHover?: (c: number) => void
  onDown?: (e: ReactPointerEvent, c: number) => void
  event?: Event
  locked?: boolean
  turn?: number
  scans?: ReturnType<typeof import('./engine').snapshots>
  hints?: number[]
}
export function Board({
  n,
  fleet = [],
  board,
  preview = [],
  bad,
  selected,
  label,
  onPick,
  onHover,
  onDown,
  event,
  locked,
  turn,
  hints = [],
  scans,
}: Props) {
  const cells = options(n)
  const zones = new Set(scans ? [...scans.values()].flatMap((s) => s.zone) : [])
  const effect = event?.action.kind
  return (
    <div
      dir="ltr"
      className="fc-grid"
      aria-label={label}
      role="group"
      style={{ gridTemplateColumns: 'repeat(' + n + ',1fr)', gridTemplateRows: 'repeat(' + n + ',1fr)' }}
      onPointerLeave={() => onHover?.(-1)}
    >
      {cells.slice(0, n).map((i) => (
        <div key={'col' + i} className="axis col" style={{ left: ((i + 0.5) / n) * 100 + '%' }}>
          {String.fromCharCode(65 + i)}
        </div>
      ))}
      {cells.slice(0, n).map((i) => (
        <div key={'row' + i} className="axis row-num" style={{ top: ((i + 0.5) / n) * 100 + '%' }}>
          {i + 1}
        </div>
      ))}
      {cells.map((i) => {
        const mark = board?.marks[i],
          target = preview.includes(i)
        const armed = board?.mines.includes(i)
        const shot = event?.report.shots.find((s) => s.cell === i)
        const status = armed ? 'armed' : mark || 'unknown'
        const vessel = fleet.find((s) => sections(s, n).includes(i))
        const scan = scans?.get(i)
        const description = vessel
          ? f('vessel', { ship: shipName(vessel.type), status: f('cell.' + (mark || 'intact')) })
          : f('cell.' + status)
        const label = scan
          ? f(scan.stale ? 'oldReading' : 'reading', { status: description, count: scan.count })
          : description
        return (
          <button
            type="button"
            key={i}
            data-coordinate={i}
            disabled={!onPick || locked}
            aria-label={f('coordinate', { at: coord(i, n), status: label })}
            aria-pressed={target}
            style={{ gridColumn: (i % n) + 1, gridRow: Math.floor(i / n) + 1 }}
            className={
              'fc-cell ' +
              status +
              (target ? (bad ? ' illegal' : ' aim') : '') +
              (selected === i ? ' center-aim' : '') +
              (hints.includes(i) ? ' hint-cell' : '') +
              (zones.has(i) ? ' scanned' : '') +
              (shot ? ' incoming-cell' : '') +
              (event?.report.losses.some((l) => l.cells.includes(i)) ? ' sinking' : '')
            }
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') onHover?.(i)
            }}
            onPointerDown={(e) => onDown?.(e, i)}
            onClick={() => onPick?.(i)}
          >
            {armed && <Cog className="armed-mine" />}
            {mark === 'hit' ? (
              <X />
            ) : mark === 'sunk' ? (
              <Flame />
            ) : mark === 'miss' ? (
              <i />
            ) : mark === 'mine' ? (
              <Bomb />
            ) : selected === i ? (
              <LocateFixed />
            ) : null}
            {scan && (
              <span
                className={'scan-count' + (mark ? ' corner' : '') + (scan.stale ? ' stale' : '')}
                title={label}
              >
                {scan.count}
              </span>
            )}
            {event?.action.kind === 'radar' && event.action.cell === i && (
              <span className="radar-wave" key={turn} />
            )}
            {shot && <span key={'shot' + turn} className={'projectile ' + effect} />}
            {shot && (
              <span
                key={turn}
                className={'impact ' + shot.mark + (mark === 'sunk' ? ' destroyed' : '')}
              />
            )}
          </button>
        )
      })}
      {fleet.map((s) => {
        const length = ships[s.type].length
        return (
          <div
            className={
              'fc-ship ' + (s.vertical ? 'v' : '') + (board?.sunk.includes(s.type) ? ' wreck' : '')
            }
            key={s.type}
            style={{
              gridColumn: (s.start % n) + 1 + ' / span ' + (s.vertical ? 1 : length),
              gridRow: Math.floor(s.start / n) + 1 + ' / span ' + (s.vertical ? length : 1),
            }}
          >
            <div style={s.vertical ? { width: length * 100 + '%', height: 100 / length + '%' } : {}}>
              <Vessel type={s.type} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function Placement({ s, c }: { s: Match; c: Controls }) {
  const { size: n, types } = s.rules
  const [fleet, setFleet] = useState<Ship[]>([])
  const [type, pick] = useState(types[0])
  const [vertical, orient] = useState(false)
  const [hover, point] = useState(-1)
  const [notice, hint] = useState('')
  const drag = useRef<{ type: number; x: number; y: number; moving: boolean; vertical: boolean } | null>(
    null
  )
  const suppress = useRef(false)
  const current = fleet.find((s) => s.type === type)
  const ghost = { type, start: hover, vertical }
  const valid = fits(fleet, ghost, n)
  const preview =
    hover >= 0
      ? sections(ghost, n).length
        ? sections(ghost, n)
        : [hover]
      : current
        ? sections(current, n)
        : []
  function select(t: number) {
    pick(t)
    orient(fleet.find((s) => s.type === t)?.vertical ?? vertical)
    point(-1)
    hint('')
  }
  function place(cell: number, t = type, v = vertical) {
    const ship = { type: t, vertical: v, start: cell }
    if (!fits(fleet, ship, n)) {
      hint('overlap')
      return
    }
    const next = [...fleet.filter((x) => x.type !== t), ship]
    setFleet(next)
    point(-1)
    hint('')
    const upcoming = types.find((x) => !next.some((s) => s.type === x))
    if (upcoming !== undefined) pick(upcoming)
  }
  function flip() {
    const v = !vertical
    if (current) {
      const next = { ...current, vertical: v }
      if (fits(fleet, next, n)) {
        setFleet(fleet.map((s) => (s.type === type ? next : s)))
        hint('')
      } else {
        hint('orientation')
      }
    }
    orient(v)
  }
  function start(e: ReactPointerEvent, t: number) {
    suppress.current = false
    drag.current = {
      type: t,
      x: e.clientX,
      y: e.clientY,
      moving: false,
      vertical: fleet.find((s) => s.type === t)?.vertical ?? vertical,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function cellAt(e: ReactPointerEvent) {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-coordinate]')
    return el ? Number(el.getAttribute('data-coordinate')) : -1
  }
  function move(e: ReactPointerEvent) {
    const d = drag.current
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
    if (!d.moving) {
      select(d.type)
      d.moving = true
    }
    point(cellAt(e))
  }
  function drop(e: ReactPointerEvent) {
    const d = drag.current
    drag.current = null
    if (!d?.moving) return
    suppress.current = true
    window.setTimeout(() => {
      suppress.current = false
    }, 120)
    const cell = cellAt(e)
    if (cell !== -1) place(cell, d.type, d.vertical)
    point(-1)
  }
  const shipAt = (i: number) => fleet.find((s) => sections(s, n).includes(i))
  return (
    <div
      className="fc-setup fc-split"
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={() => {
        drag.current = null
        point(-1)
      }}
    >
      <section>
        <div className="fc-line">
          <h2>{t('fleetClash.deploy')}</h2>
          <b dir="ltr">{f('fraction', { value: fleet.length, max: types.length })}</b>
        </div>
        <Board
          n={n}
          fleet={fleet}
          preview={preview}
          bad={hover >= 0 && !valid}
          label={t('fleetClash.placeGrid')}
          onHover={point}
          onDown={(e, i) => {
            const ship = shipAt(i)
            if (ship) start(e, ship.type)
          }}
          onPick={(i) => {
            if (suppress.current) return
            const target = shipAt(i)
            if (target) select(target.type)
            else place(i)
          }}
        />
        <p className={'fc-note ' + (notice ? 'fc-warn' : '')} aria-live="polite">
          {f(notice || 'placeHint')}
        </p>
      </section>
      <section>
        <div className="fc-line fc-cmd">
          <strong>{sailor(s, s.me)}</strong>
          <button onClick={flip} aria-label={t('fleetClash.rotate')}>
            <RotateCw />
            {vertical ? t('fleetClash.vertical') : t('fleetClash.horizontal')}
          </button>
        </div>
        <div className="roster">
          {types.map((t) => (
            <button
              className="fc-pick"
              key={t}
              aria-pressed={type === t}
              onPointerDown={(e) => start(e, t)}
              onClick={() => {
                if (!suppress.current) select(t)
              }}
            >
              <div style={{ width: ships[t].length * 17 }}>
                <Vessel type={t} />
              </div>
              <span>{shipName(t)}</span>
              <b>{fleet.some((s) => s.type === t) ? <Check /> : ships[t].length}</b>
            </button>
          ))}
        </div>
        <div className="fc-actions">
          <button
            onClick={() => {
              const f = randomFleet(s.rules)
              setFleet(f)
              orient(f[0].vertical)
              hint('')
              point(-1)
              pick(f[0].type)
            }}
          >
            <Shuffle />
            {t('common.random')}
          </button>
          <button
            onClick={() => {
              setFleet([])
              select(types[0])
              orient(false)
            }}
          >
            <Undo2 />
            {t('fleetClash.reset')}
          </button>
        </div>
        <button
          className="fc-main"
          disabled={!validFleet(s.rules, fleet)}
          onClick={() => c.ready(fleet)}
        >
          <Check />
          {t('fleetClash.ready')}
        </button>
        <p className="fc-note">{t('fleetClash.readyHint')}</p>
      </section>
    </div>
  )
}
