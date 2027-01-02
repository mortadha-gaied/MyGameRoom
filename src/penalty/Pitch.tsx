import { useLayoutEffect, useRef, useId, memo } from 'react'
import { Crosshair, Shield, Check } from 'lucide-react'
import { directions, type Direction, type Kick } from './engine'
import { Athlete } from './Player'
import { ground, type Stadium, type Team } from './teams'
import { animate, targets } from './motion'
import { useLocale } from '../i18n'
import { tr } from './labels'

const blades = Array.from(
  { length: 590 },
  (_, i) => 'M' + ((i * 317 + i * i * 5) % 499) + ' ' + ((i * i * 71 + 11 * i) % 153) + 'l-1-3'
).join('')
const PitchBase = memo(function PitchBase({ theme }: { theme: Stadium }) {
  useLocale()
  const uid = useId()
  const fill = (name: string) => 'url(#' + uid + name + ')'
  return (
    <>
      <div className="pd-stands" style={{ backgroundImage: 'url(' + ground(theme) + ')' }} />
      <svg className="pd-layer" viewBox="0 0 1000 1040" overflow="visible">
        <defs>
          <pattern id={uid + 'grass'} width="500" height="156" patternUnits="userSpaceOnUse">
            <path d={blades} strokeWidth="1.35" stroke="#ffffab" opacity=".18" />
            <path d={blades} transform="translate(5 4)" stroke="#052d21" strokeWidth="2" opacity=".17" />
          </pattern>
          <pattern id={uid + 'weave'} width="19" height="19" patternUnits="userSpaceOnUse">
            <path d="M19 0H0V19" stroke="#e5faff" fill="none" strokeWidth="2.8" opacity=".82" />
          </pattern>
          <linearGradient id={uid + 'green'} x2="0" y2="1">
            <stop
              stopColor={theme === 'night' ? '#82d661' : theme === 'sunset' ? '#b5d456' : '#80ce49'}
            />
            <stop offset=".32" stopColor="#22934a" />
            <stop offset=".75" stopColor="#0a6545" />
            <stop offset="1" stopColor="#073239" />
          </linearGradient>
          <linearGradient id={uid + 'steel'}>
            <stop stopColor="#8595ac" />
            <stop offset=".32" stopColor="#fff" />
            <stop offset=".76" stopColor="#fff" />
            <stop offset="1" stopColor="#bcd7f8" />
          </linearGradient>
        </defs>
        {Array.from({ length: 36 }, (_, n) => (
          <circle
            key={n}
            className="pd-camera"
            fill="white"
            cx={((n * 357) % 1600) - 300}
            cy={145 + ((n * n * 61) % 258)}
            r={3 + (n % 4)}
            style={{ animationDelay: '-' + (n % 19) * 0.33 + 's' }}
          />
        ))}
        <path fill={fill('green')} d="M-1600 468H2600V1490H-1600Z" />
        <path
          d="M-1600 499H2600V519H-1600ZM-1600 549H2600V584H-1600ZM-1600 633H2600V695H-1600ZM-1600 783H2600V905H-1600ZM-1600 1079H2600V1300H-1600Z"
          fill="#124e26"
          opacity=".18"
        />
        <path fill={fill('grass')} d="M-1600 502H2600V1600H-1600Z" />
        <path
          d="M-1600 551H2600M-1140 732H2140M-534 551L-1140 732M1534 551L2140 732"
          stroke="#ffffee"
          strokeWidth="7"
          opacity=".86"
          fill="none"
        />
        <ellipse cx="500" cy="877" rx="43" ry="12" fill="#fffde4" opacity=".85" />
        <path d="M87 553L-37 614H893L914 554Z" fill="#002939" opacity=".25" />
        {Array.from({ length: 11 }, (_, j) => (
          <g key={j} transform={'translate(' + ((j - 5) * 328 + 336) + ' 427)'}>
            <rect
              width="326"
              height="51"
              fill={j % 2 ? '#2536ac' : '#0c182f'}
              stroke="#89f2ff"
              strokeWidth="2"
            />
            <path d="M1 0H326L302 9H1Z" fill={j % 2 ? '#4ff4dc' : '#8f75ff'} />
            <text
              x="163"
              y="41"
              fontWeight="900"
              fontStyle="italic"
              textAnchor="middle"
              fontSize="32"
              fill="#e8feff"
            >
              {tr('ads.' + (j % 3))}
            </text>
          </g>
        ))}
        <path d="M91 276H909V553L861 517H139L91 553Z" fill="#071430" opacity=".47" />
        <g className="pd-mesh">
          <path d="M94 277H906V550L857 519H143L94 550Z" fill={fill('weave')} />
          <path
            d="M94 277L143 302H857L906 277M143 302V519L94 550M857 302V519L906 550M143 519H857"
            stroke="white"
            opacity=".64"
            strokeWidth="4"
            fill="none"
          />
          {Array.from({ length: 15 }, (_, n) => (
            <path
              key={n}
              d={
                'M94 ' +
                (277 + n * 19) +
                'L143 ' +
                (302 + n * 15.5) +
                'M906 ' +
                (277 + n * 19) +
                'L857 ' +
                (302 + n * 15.5)
              }
              stroke="#d5f8ff"
              strokeWidth="1.7"
              opacity=".7"
            />
          ))}
        </g>
        <path d="M89 561V270H911V561" stroke="#112b48" strokeWidth="23" opacity=".4" fill="none" />
        {[88, 912].map((x) => (
          <rect key={x} x={x - 8} y="265" width="17" height="295" rx="3" fill={fill('steel')} />
        ))}
        <rect x="80" y="262" width="840" height="17" rx="5" fill="white" />
        <path d="M93 278H905" stroke="#a6bbd9" strokeWidth="4" />
      </svg>
    </>
  )
})
function Football() {
  const id = useId()
  return (
    <g className="pd-ball">
      <radialGradient id={id} cx=".35" cy=".22" r=".76">
        <stop stopColor="white" />
        <stop offset=".61" stopColor="#f9faff" />
        <stop offset="1" stopColor="#92a6c4" />
      </radialGradient>
      <circle r="26" fill={'url(#' + id + ')'} stroke="#102137" strokeWidth="1.8" />
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={'rotate(' + a + ')'}>
          <path d="M0-8V-18" stroke="#45618b" strokeWidth="1.3" />
          <path d="M-10-24L-6-19L0-16L7-19L9-24Q0-28-10-24" fill="#0d1b35" />
        </g>
      ))}
      <path d="M0-10L10-3L6 8H-6L-10-3Z" fill="#101932" />
      <ellipse cx="-8" cy="-12" rx="9" ry="6" fill="white" opacity=".42" />
    </g>
  )
}
interface Props {
  theme: Stadium
  team: Team
  opponent: Team
  alt: boolean
  k: Kick | null
  shooting: boolean
  still: boolean
  choice: Direction | null
  select: (d: Direction) => void
  locked: boolean
}
export function Pitch({
  theme,
  team,
  opponent,
  alt,
  k,
  shooting,
  still,
  choice,
  select,
  locked,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => animate(ref.current!, k, shooting, still), [k, shooting, still, theme, alt])
  return (
    <div className={'pd-field ' + (shooting ? '' : 'pd-defend')} dir="ltr">
      <div className="pd-frame" ref={ref}>
        <PitchBase theme={theme} />
        <svg className="pd-layer" viewBox="0 0 1000 1040" overflow="visible" aria-hidden="true">
          <ellipse className="pd-keep-shadow" rx="66" ry="10" fill="#041224" opacity=".45" />
          <g className="pd-keeper">
            <Athlete team={opponent} alt={!alt} keeper against={team} />
          </g>
          <ellipse className="pd-run-shadow" rx="57" ry="12" fill="#031735" opacity=".45" />
          <g className="pd-kicker">
            <Athlete team={team} back alt={alt} />
          </g>
          <ellipse className="pd-ball-shadow" rx="28" ry="8" fill="#041229" opacity=".64" />
          <g className="pd-trail" opacity="0">
            <path d="M-11 0L0 130L11 0Z" fill="white" opacity=".43" />
            <path d="M-16 8L-9 92L-10 8ZM16 8L10 82L10 8Z" fill={team.secondary} />
          </g>
          <g className="pd-burst" opacity="0" fill={k?.goal ? team.primary : opponent.primary}>
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                transform={'rotate(' + i * 30 + ')'}
                d="M-4 22 L0 58 L4 22Z"
                stroke="white"
                strokeWidth="1.5"
              />
            ))}
          </g>
          <Football />
        </svg>
        {!k &&
          !locked &&
          directions.map((d) => {
            const [x, y] = targets[d]
            const Icon = choice === d ? Check : shooting ? Crosshair : Shield
            return (
              <button
                key={d}
                className="pd-target"
                data-spot={d}
                aria-label={tr('dir.' + d)}
                aria-pressed={choice === d}
                style={{ left: x / 10 + '%', top: y / 10.4 + '%' }}
                onClick={() => select(d)}
              >
                <Icon />
              </button>
            )
          })}
      </div>
    </div>
  )
}
