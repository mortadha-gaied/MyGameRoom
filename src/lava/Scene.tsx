import { memo, useId, useMemo, useState, useEffect, type CSSProperties } from 'react'
import { Pet, type Mood } from './Pet'
import { descent, type Look, type Theme } from './engine'
import './scene.css'

type Props = {
  theme: Theme
  look: Look
  max: number
  left: number
  result: 'won' | 'lost' | 'draw' | null
  event?: 'hit' | 'miss'
  turn: number
}
export function mood(max: number, left: number): Mood {
  return left <= 1
    ? 'panic'
    : left === max
      ? 'happy'
      : max - left === 1
        ? 'oops'
        : max - left === 2
          ? 'uneasy'
          : 'worried'
}
const pots = {
  cave: ['#7842ad', '#1e1036', '#ff9122', '#ff4016', '#ffe964'],
  temple: ['#28958b', '#08253c', '#ffc138', '#ff7b19', '#fff797'],
  lab: ['#2651bc', '#201450', '#b677ff', '#a5f931', '#e7ff97'],
  castle: ['#94445d', '#160d28', '#ff6434', '#eb2022', '#ffe368'],
  candy: ['#ff82c4', '#b62388', '#99fff3', '#ff62a1', '#ffeba3'],
}
export const Scene = memo(function Scene({ theme, look, max, left, result, event, turn }: Props) {
  const uid = useId(),
    fill = (id: string) => 'url(#' + uid + id + ')'
  const [rim, bottom, gold, lava, foam] = pots[theme]
  const lost = result === 'lost' || left === 0,
    won = result === 'won',
    hot = descent(left, max)
  const [smiling, smile] = useState(false)
  useEffect(() => {
    if (event !== 'hit' || result) {
      smile(false)
      return
    }
    smile(true)
    const clear = window.setTimeout(() => smile(false), 730)
    return () => clearTimeout(clear)
  }, [event, turn, result])
  const feeling = lost ? 'lost' : won ? 'won' : smiling ? 'happy' : mood(max, left)
  const parts = useMemo(
    () => Array.from({ length: 20 }, () => [Math.random(), Math.random(), Math.random()]),
    []
  )
  return (
    <div
      aria-hidden="true"
      data-mood={feeling}
      data-stage={max - left}
      className={['lr-world', 'env-' + theme, lost ? 'lr-lost' : won ? 'lr-won' : ''].join(' ')}
      style={
        {
          backgroundImage: 'url(' + import.meta.env.BASE_URL + 'lava-' + theme + '.webp)',
          '--foam': foam,
          '--fire': lava,
          '--danger': hot,
        } as CSSProperties
      }
    >
      <div className="lr-heat" />
      <svg viewBox="0 0 420 266" className="lr-stage">
        <defs>
          <linearGradient id={uid + 'pot'}>
            <stop stopColor={bottom} />
            <stop offset=".2" stopColor={rim} />
            <stop offset=".63" stopColor={bottom} />
            <stop offset=".94" stopColor={rim} />
            <stop offset="1" stopColor={bottom} />
          </linearGradient>
          <linearGradient id={uid + 'trim'} x2="0" y2="1">
            <stop stopColor="#fffec5" />
            <stop offset=".35" stopColor={gold} />
            <stop offset="1" stopColor="#8c341c" />
          </linearGradient>
          <radialGradient id={uid + 'lava'}>
            <stop stopColor="#ffffd3" />
            <stop offset=".64" stopColor={foam} />
            <stop offset="1" stopColor={lava} />
          </radialGradient>
          <pattern id={uid + 'rope'} width="8" height="7" patternUnits="userSpaceOnUse">
            <rect width="8" height="7" fill="#cb6121" />
            <path d="M0 -4L8 1M0 3L8 8" stroke="#ffcc65" strokeWidth="3.7" />
          </pattern>
        </defs>
        {parts.map(([x, y, z], i) => (
          <circle
            key={i}
            className="lr-spark"
            cx={x * 420}
            cy={239 + y * 28}
            r={z * 2 + 0.8}
            fill={theme === 'lab' ? '#97ffea' : theme === 'candy' ? '#fff2ff' : foam}
            style={{ animationDelay: -y * 5 + 's', animationDuration: 2.6 + z * 3 - hot * 1.2 + 's' }}
          />
        ))}
        <g stroke={bottom} strokeWidth="5" fill={fill('trim')}>
          {[1, -1].map((n) => (
            <g key={n} transform={'translate(210 0) scale(' + n + ' 1)'}>
              <ellipse cx="111" cy="233" rx="27" ry="18" />
              <ellipse cx="111" cy="233" rx="17" ry="9" fill={bottom} />
              {theme === 'castle' && <path d="M90 217L138 173L126 226Z" />}
            </g>
          ))}
          <path
            d={
              theme === 'temple'
                ? 'M90 205L117 280H303L330 205Z'
                : 'M94 204Q86 294 210 294Q334 294 326 204Z'
            }
            fill={fill('pot')}
          />
          <ellipse cx="210" cy="206" rx="125" ry="29" fill={fill('trim')} />
          <ellipse cx="210" cy="204" rx="118" ry="23" fill={bottom} />
          <ellipse
            className="lr-liquid"
            cx="210"
            cy="204"
            rx="113"
            ry="20"
            fill={fill('lava')}
            stroke={lava}
            strokeWidth="3"
          />
          <g fill="none" strokeLinecap="round">
            <path
              d="M115 203Q128 194 166 194M267 213Q302 211 309 203"
              stroke="#ffffffb8"
              strokeWidth="3"
            />
            <path
              className="lr-ripple"
              d="M136 210Q162 201 188 207T258 205"
              stroke={lava}
              opacity=".54"
              strokeWidth="3"
            />
            <path
              className="lr-ripple"
              d="M180 197Q205 191 220 196T271 197"
              stroke="#fffde7"
              strokeWidth="2.5"
            />
          </g>
          <path d="M105 232Q210 273 315 232" fill="none" stroke={gold} strokeWidth="4" />
          {theme === 'candy' ? (
            <path
              d="M97 219Q100 252 122 237Q143 225 149 251Q169 273 178 241Q183 227 209 238Q228 248 258 229Q276 223 290 248Q317 251 321 219Q210 254 97 219"
              stroke="#f8adb5"
              fill="#fff4fe"
            />
          ) : theme === 'temple' ? (
            Array.from({ length: 7 }, (_, i) => (
              <path
                key={i}
                transform={'translate(' + (129 + i * 27) + ' ' + (255 - Math.abs(3 - i) * 4) + ')'}
                d="M0 -7L7 0L0 7L-7 0Z"
                fill={foam}
                strokeWidth="2"
              />
            ))
          ) : (
            <g transform="translate(210 247)">
              <circle r="23" fill={fill('trim')} />
              <circle r="17" fill={bottom} stroke={gold} strokeWidth="2" />
              {theme === 'lab' ? (
                <path d="M7 -11A13 13 0 1 0 12 6Q-7 7 7 -11" fill={foam} stroke="none" />
              ) : theme === 'castle' ? (
                <path d="M-11 8L-13 -7L-5 -2L0 -12L5 -2L13 -7L11 8Z" fill={gold} stroke="none" />
              ) : (
                <g fill={foam} stroke="none">
                  <path d="M-9 7Q0 -11 9 7Q11 12 0 10Q-11 12 -9 7" />
                  {[-10, -4, 4, 10].map((x) => (
                    <ellipse cx={x} cy={Math.abs(x) - 12} rx="3" ry="4" key={x} />
                  ))}
                </g>
              )}
            </g>
          )}
        </g>
        {[0, 1, 2, 3].map((i) => (
          <ellipse
            key={i}
            className="lr-steam"
            fill={foam}
            cx={146 + 42 * i}
            cy="210"
            rx="12"
            ry="6"
            style={{ animationDelay: i * -0.57 + 's' }}
          />
        ))}
        <g className="lr-lift" style={{ transform: 'translateY(' + (won ? 0 : hot * 76) + 'px)' }}>
          <g className="lr-swing">
            {[147, 267].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="-185"
                  width="7"
                  height="320"
                  fill={fill('rope')}
                  stroke="#56233c"
                  strokeWidth="1.8"
                />
                <path d={'M' + (x - 2) + ' 123h12'} stroke="#ffe791" strokeWidth="6" />
              </g>
            ))}
            <rect
              x="137"
              y="126"
              width="146"
              height="15"
              rx="7"
              fill="#844025"
              stroke="#351429"
              strokeWidth="3"
            />
            <rect x="139" y="126" width="142" height="8" rx="4" fill={fill('trim')} />
            <g transform="translate(149 7) scale(.76)">
              <g key={turn} className={'lr-reaction ' + (event || '')}>
                <svg width="160" height="164" overflow="visible">
                  <Pet look={look} mood={feeling} />
                </svg>
              </g>
            </g>
          </g>
        </g>
        <g className="lr-bubbles" key={'foam' + turn}>
          {parts.slice(0, 9 + Math.round(hot * 9)).map(([x, y, z], i) => (
            <g
              key={i}
              className="lr-bubble"
              style={{ animationDelay: -y * 3 + 's', animationDuration: 1 + z * 1.8 - hot * 0.44 + 's' }}
            >
              <circle
                cx={107 + x * 200}
                cy={203 + y * 9}
                r={2 + z * 7}
                fill={lava}
                stroke={foam}
                strokeWidth="2"
              />
              <circle cx={106 + x * 200} cy={201 + y * 9} r={1 + z * 2} fill="#fffada" />
            </g>
          ))}
        </g>
        {lost && (
          <g className="lr-splash" strokeLinecap="round">
            {[-1, 1].map((side) => (
              <g key={side} transform={'translate(210 206) scale(' + side + ' 1)'}>
                <path
                  d="M-3 7Q20 -2 36 -42Q34 -13 53 -20Q73 -44 89 -30Q67 -31 70 0L45 7Z"
                  fill={lava}
                  stroke={foam}
                  strokeWidth="3.6"
                />
                <circle fill={foam} cx="83" cy="-55" r="5" />
                <circle fill={lava} cx="52" cy="-65" r="6" />
              </g>
            ))}
          </g>
        )}
        {lost && (
          <g className="lr-poof">
            {parts.slice(0, 12).map(([x, y, z], i) => (
              <circle
                key={i}
                cx={160 + x * 100}
                cy={162 + y * 37}
                r={13 + 21 * z}
                fill={i % 2 ? '#fff5c6' : '#efbbff'}
              />
            ))}
          </g>
        )}
        {(won || event === 'hit') && (
          <g key={'stars' + turn}>
            {parts.map(([x, y, z], i) => (
              <g
                key={i}
                transform={'translate(' + (40 + x * 340) + ' ' + y * 188 + ') scale(' + (z + 0.3) + ')'}
              >
                <path
                  className="lr-twinkle"
                  d="M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11"
                  fill={i % 2 ? '#fffac3' : '#ffbc25'}
                  style={{ animationDelay: x * 0.66 + 's' }}
                />
              </g>
            ))}
          </g>
        )}
      </svg>
    </div>
  )
})
