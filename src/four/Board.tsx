import { memo, useState, type CSSProperties } from 'react'
import { ChevronDown, Diamond, Plus } from 'lucide-react'
import { t, useLocale } from '../i18n'
import { landing, type Seat, type Game } from './engine'
import { fallTime, preview } from './effects'

export function Disc({ seat }: { seat: Seat }) {
  return (
    <span aria-hidden="true" className={'fr-disc fr-p' + seat}>
      <i />
      {seat === 0 ? <Diamond /> : <Plus />}
    </span>
  )
}

interface Props {
  g: Game
  names: string[]
  active: boolean
  animated: boolean
  sound: boolean
  onDrop: (c: number) => void
}
const Holes = memo(function Holes({ g, animated }: { g: Game; animated: boolean }) {
  const last = g.moves.at(-1)?.index
  const win = new Set(g.lines.flat())
  return (
    <>
      {g.cells.map((cell, i) => {
        const row = Math.floor(i / g.rules.columns)
        const landing = animated && i === last
        return (
          <div
            className={'fr-hole' + (i === last ? ' latest' : '') + (win.has(i) ? ' winner' : '')}
            key={i}
          >
            {cell !== null && (
              <div
                className={'fr-piece' + (landing ? ' falling' : '')}
                style={
                  landing
                    ? ({
                        '--fall': fallTime(row) + 'ms',
                        '--lift': -(row + 1.12) * 117 + '%',
                      } as CSSProperties)
                    : undefined
                }
              >
                <Disc seat={cell} />
              </div>
            )}
          </div>
        )
      })}
    </>
  )
})

export function Board({ g, names, active, animated, sound, onDrop }: Props) {
  useLocale()
  const [hover, point] = useState<number | null>(null)
  const { columns: n, rows, goal } = g.rules
  const hints = Array.from({ length: n }, (_, i) => i)
  const center = Math.floor((n - 1) / 2)
  const fallback = hints
    .filter((i) => g.cells[i] === null)
    .sort((a, b) => Math.abs(a - center) - Math.abs(b - center))[0]
  const selected = active ? (hover !== null && g.cells[hover] === null ? hover : fallback) : undefined
  const target = selected === undefined ? -1 : landing(g.cells, n, selected)
  const coord = (i: number) => ({ x: (i % n) + 0.5, y: Math.floor(i / n) + 0.5 })
  return (
    <div
      className={'fr-board' + (g.lines.length ? ' won' : '') + (animated ? ' animate-last' : '')}
      dir="ltr"
      role="group"
      aria-label={t('four.board', { columns: n, rows, goal })}
      style={{ '--cols': n, '--rows': rows } as CSSProperties}
    >
      <div className="fr-rail" aria-hidden="true">
        {hints.map((i) => (
          <span key={i}>
            {selected === i ? (
              <Disc seat={g.turn} />
            ) : active && g.cells[i] === null ? (
              <ChevronDown />
            ) : null}
          </span>
        ))}
      </div>
      <div className="fr-frame">
        <div className="fr-grid">
          <Holes g={g} animated={animated} />
          {g.lines.map((line, i) => {
            const a = coord(line[0]),
              b = coord(line[line.length - 1])
            return (
              <svg
                className="fr-join"
                aria-hidden="true"
                key={i}
                viewBox={'0 0 ' + n + ' ' + rows}
                preserveAspectRatio="none"
              >
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeLinecap="round" pathLength={1} />
                <circle cx={a.x} cy={a.y} r=".092" />
                <circle cx={b.x} cy={b.y} r=".092" />
              </svg>
            )
          })}
          <div className="fr-columns" onPointerLeave={() => point(null)}>
            {hints.map((i) => {
              const slot = landing(g.cells, n, i),
                full = slot < 0
              const stack = g.moves
                .filter((m) => m.column === i)
                .map((m) => names[m.seat])
                .join(' · ')
              return (
                <button
                  type="button"
                  className={'fr-column' + (selected === i ? ' chosen' : '')}
                  key={i}
                  data-column={i}
                  aria-label={t(full ? 'four.full' : 'four.column', {
                    column: i + 1,
                    row: rows - Math.floor(slot / n),
                  })}
                  aria-description={stack ? t('four.stack', { names: stack }) : undefined}
                  disabled={!active || full}
                  onFocus={(e) => {
                    if (e.target.matches(':focus-visible')) point(i)
                  }}
                  onBlur={() => point(null)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && active && !full) {
                      point(i)
                      if (sound) preview()
                    }
                  }}
                  onPointerDown={() => point(i)}
                  onClick={(e) => {
                    point(null)
                    e.currentTarget.blur()
                    onDrop(i)
                  }}
                >
                  {selected === i && target >= 0 && (
                    <span
                      className={'fr-ghost fr-p' + g.turn}
                      style={{ top: ((Math.floor(target / n) + 0.5) / rows) * 100 + '%' }}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
