import { memo, useId, type CSSProperties } from 'react'
import { kit, type Team, type Kit } from './teams'
const star = 'M0-6 1.7-2 6-1.8 2.75 1 3.8 5.2 0 3.1 -3.8 5.2 -2.75 1 -6-1.8 -1.7-2Z'
function Stars({ count, y }: { count: number; y: number }) {
  return count > 0 ? (
    <g fill="#ffdc54" stroke="#9d5315" strokeWidth=".85" data-stars={count}>
      {Array.from({ length: count }, (_, j) => (
        <path
          d={star}
          transform={'translate(' + (j - (count - 1) / 2) * 15 + ' ' + y + ') scale(1.18)'}
          key={j}
        />
      ))}
    </g>
  ) : null
}
export const Badge = memo(function Badge({ team: c }: { team: Team }) {
  const id = useId()
  const full = c.stars[0] > 0
  return (
    <svg
      className="pd-badge"
      data-badge={c.id}
      viewBox={full ? '-36 0 72 96' : '-40 -3 80 102'}
      aria-hidden="true"
      overflow="visible"
    >
      <Stars count={c.stars[0]} y={8} />
      <Stars count={c.stars[1]} y={88} />
      <g transform={full ? '' : 'translate(0 -12) scale(1.25)'}>
        <defs>
          <clipPath id={id}>
            <path d="M-26 25Q0 14 26 25V45Q26 64 0 73Q-26 64 -26 45Z" />
          </clipPath>
        </defs>
        <path
          d="M-31 21Q0 8 31 21V45Q31 68 0 79Q-31 68 -31 45Z"
          fill="#0d172a"
          stroke={full ? '#ffd75c' : '#f7faff'}
          strokeWidth="2.4"
        />
        <g clipPath={'url(#' + id + ')'}>
          <path d="M-28 16H28V76H-28Z" fill={c.primary} />
          <g fill={c.secondary}>
            {c.pattern === 'hoops' ? (
              <path d="M-30 28H30V36H-30ZM-30 53H30V61H-30Z" />
            ) : c.pattern === 'stripes' ? (
              <path d="M-18 17H-10V75H-18ZM-4 14H4V75H-4ZM10 17H18V75H10Z" />
            ) : c.pattern === 'halves' ? (
              <path d="M0 14H27V78H0Z" />
            ) : c.pattern === 'band' ? (
              <path d="M-10 12H10V78H-10Z" />
            ) : (
              <path d="M-27 50L29 19V39L-27 70Z" />
            )}
          </g>
          <path d="M-27 23L22 15L-28 57Z" fill="white" opacity=".23" />
          <path d="M-26 51L0 68L26 51V76H-26Z" opacity=".22" />
          <path d="M-28 33H28V54H-28Z" fill="#0a132a" />
          <text
            direction="ltr"
            textAnchor="middle"
            y="50"
            fontFamily="Arial,sans-serif"
            fill="white"
            fontWeight="900"
            fontSize={c.id.length < 3 ? 19 : 16}
          >
            {c.id}
          </text>
        </g>
      </g>
    </svg>
  )
})
function Mark({ team, x, y, size }: { team: Team; x: number; y: number; size: number }) {
  return (
    <svg x={x - size / 2} y={y - size * 0.65} width={size} height={size * 1.3} overflow="visible">
      <Badge team={team} />
    </svg>
  )
}
const torso =
  'M-11-76Q-24-73-30-67L-27-52L-22-25L-24-15L-22-9L-25 0Q0 6 25 0L22-9L25-18L22-23L27-52L30-67Q23-74 11-76Z'
function Jersey({ k, team, back, id }: { k: Kit; team: Team; back: boolean; id: string }) {
  return (
    <g>
      <clipPath id={id + 'cut'}>
        <path d={torso} />
      </clipPath>
      <g clipPath={'url(#' + id + 'cut)'}>
        <path d={torso} fill={k.primary} />
        <g fill={k.secondary}>
          {k.pattern === 'stripes' ? (
            <path d="M-22-80H-13V5H-22ZM-4.5-80H4.5V5H-4.5ZM13-80H22V5H13Z" />
          ) : k.pattern === 'hoops' ? (
            <path d="M-36-66H36V-55H-36ZM-36-44H36V-33H-36ZM-36-22H36V-11H-36Z" />
          ) : k.pattern === 'sash' ? (
            <path d="M-34-45L30-82V-58L-34-19Z" />
          ) : k.pattern === 'halves' ? (
            <path d="M0-80H33V5H0Z" />
          ) : k.pattern === 'band' ? (
            <path d="M-12-78H12V5H-12Z" />
          ) : null}
        </g>
        <path d={torso} fill={'url(#' + id + 'cloth)'} />
        <path
          d="M-29-58L-19-33L6-22L-17-27L-2-16L-23-23L-12-13L-25-17ZM29-61L17-33L5-28L21-31L13-19L24-25L7-8L24-13L15-5L26-2Z"
          fill="#0e1227"
          opacity=".24"
        />
        <path
          d="M-29-68L-8-74L-24-61ZM-21-23L5-19L-13-19ZM-23-9L8-4H-19ZM16-65L29-70L26-55Z"
          fill="white"
          opacity=".28"
        />
      </g>
      <path d="M-13-75Q0-59 13-75" stroke={k.secondary} strokeWidth="4" fill="none" />
      {back ? (
        <>
          <path d="M-12-58H12V-24H-12Z" fill={k.primary} opacity=".7" />
          <text
            y="-28"
            textAnchor="middle"
            direction="ltr"
            fontFamily="Arial,sans-serif"
            fontWeight="900"
            stroke="#12152a"
            strokeWidth="2.4"
            paintOrder="stroke"
            fill="white"
            fontSize="33"
          >
            {9}
          </text>
          <Mark team={team} x={0} y={-62} size={6} />
        </>
      ) : (
        <>
          <Mark team={team} x={k.crestX} y={-55} size={10} />
          <path
            d="M-17-55L-13-58L-16-53L-8-57L-12-52H-17Z"
            fill="white"
            stroke="#0e1f40"
            strokeWidth=".6"
          />
          <path
            d="M-7-32L-4-40L2-36L7-41L4-32L0-34Z"
            fill="#fff"
            opacity=".76"
            stroke="#172438"
            strokeWidth=".6"
          />
        </>
      )}
    </g>
  )
}
export function Shirt({ team, keeper = false }: { team: Team; keeper?: boolean }) {
  const id = useId(),
    k = kit(team, keeper)
  return (
    <svg className="pd-shirt" viewBox="-52 -81 104 88" aria-hidden="true">
      <Shades id={id} />
      <path
        d="M-20-72L-36-65L-50-42L-32-33L-20-49H20L32-33L50-42L36-65L20-72Z"
        fill={k.pattern === 'sleeves' ? k.secondary : k.primary}
      />
      <path
        d="M-49-44L-32-36M49-44L32-36"
        fill="none"
        stroke={k.pattern === 'sleeves' ? k.primary : k.secondary}
        strokeWidth="4"
      />
      <Jersey id={id} k={k} team={team} back={false} />
    </svg>
  )
}
function Shades({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id + 'cloth'}>
        <stop stopColor="#04122a" stopOpacity=".52" />
        <stop offset=".23" stopColor="#fff" stopOpacity=".13" />
        <stop offset=".52" stopColor="#fff" stopOpacity=".02" />
        <stop offset=".88" stopColor="#02061e" stopOpacity=".37" />
        <stop offset="1" stopColor="#fff" stopOpacity=".28" />
      </linearGradient>
      <linearGradient id={id + 'skin'} x2="1" y2=".32">
        <stop stopColor="var(--shadow)" />
        <stop offset=".47" stopColor="var(--skin)" />
        <stop offset=".86" stopColor="var(--skin)" />
        <stop offset="1" stopColor="var(--lit)" />
      </linearGradient>
    </defs>
  )
}
function Head({ id, back, alt }: { id: string; back: boolean; alt: boolean }) {
  return (
    <g data-joint="head">
      <path d="M-9-85L-10-75Q0-65 10-75L9-85" fill="var(--shadow)" />
      <path
        d="M-16-98Q-24-103-18-90L-13-89L-8-81Q0-74 8-81L14-89L18-91Q23-104 16-98L12-110H-13Z"
        fill={'url(#' + id + 'skin)'}
      />
      <path
        d={
          alt
            ? 'M-16-94Q-25-111-14-116Q-9-124 10-117Q22-115 16-93L12-100L12-107Q0-103-13-107L-12-99Z'
            : 'M-16-93L-19-108L-22-110L-17-113L-18-119L-10-117L-7-123L-3-119Q18-124 19-110L17-96L14-93L12-107Q4-101-11-106L-13-96Z'
        }
        fill="#15182c"
      />
      <path d="M-15-112Q-7-120 7-116L2-114L12-114Q3-109-15-112" fill="#40425a" />
      {back ? (
        <path d="M-17-108L-14-89Q-1-82 14-89L17-110Z" fill="#17192b" />
      ) : (
        <g>
          <path
            d="M-14-94L-12-87L-6-85Q0-88 6-85L12-87L14-94L13-86L7-79Q-1-75-8-80L-14-87Z"
            fill="#241c2c"
            opacity={alt ? 0.8 : 0.41}
          />
          <path d="M-12-99L-4-97M4-97L12-99" stroke="#251725" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M-11-95Q-7-96-4-94M4-94Q8-96 11-95" fill="none" stroke="white" strokeWidth="2.8" />
          <path d="M-7-96V-93M7-96V-93" stroke="#181728" strokeWidth="2.7" />
          <path d="M0-95L-2-89L2-89" stroke="var(--shadow)" fill="none" strokeWidth="1.4" />
          <path d="M-4-85Q0-83 4-85" fill="none" stroke="#ffded1" strokeWidth="1.5" />
        </g>
      )}
    </g>
  )
}
const thigh = 'M-12-3Q0-9 12-1L11 20L8 33L-10 34L-14 18Z'
const calf = 'M-7 4Q-12 19-6 32L-5 49H6L5 36L9 17L7 4Z'
function Leg({ k, id, side, back }: { k: Kit; id: string; side: number; back: boolean }) {
  return (
    <g transform={'translate(' + side * 11 + ' -1) scale(' + side + ' 1)'}>
      <g data-joint={side === 1 ? 'rthigh' : 'lthigh'}>
        <g transform="translate(0 48)">
          <g data-joint={side === 1 ? 'rshin' : 'lshin'}>
            <path d="M-7-3Q-12 8-7 19H7L7-4Z" fill={'url(#' + id + 'skin)'} />
            <path d={calf} fill={k.socks} />
            <path d="M-8 10H8M-8 14H8" stroke={k.secondary} strokeWidth="2.2" />
            <path d={calf} fill={'url(#' + id + 'cloth)'} />
            <path
              d={back ? 'M-6 45L6 45L13 51L11 56H-8L-9 53Z' : 'M-6 45L6 45L16 51Q20 56 14 57H-8L-9 53Z'}
              fill="#131931"
              stroke="#070e23"
              strokeWidth="1"
            />
            <path d="M-7 48L0 51L8 49L14 53L-7 54Z" fill="#c4ff35" />
            <path d="M-7 57H-3M6 57H10" stroke="#ebf8ff" strokeWidth="2" />
          </g>
        </g>
        <path d="M-11 19L-7 46Q0 60 7 48L11 19Z" fill={'url(#' + id + 'skin)'} />
        <path d={thigh} fill={k.shorts} />
        <path d={thigh} fill={'url(#' + id + 'cloth)'} />
        <path d="M9 1L6 30L-10 32" stroke={k.secondary} strokeWidth="2.4" fill="none" />
        <path d="M-10 2L7 18L-9 10" opacity=".24" />
      </g>
    </g>
  )
}
function Arm({ k, id, side, keeper }: { k: Kit; id: string; side: number; keeper: boolean }) {
  const skin = 'url(#' + id + 'skin)',
    shade = 'url(#' + id + 'cloth)'
  return (
    <g transform={'translate(' + side * 25 + ' -61) scale(' + side + ' 1)'}>
      <g data-joint={side === 1 ? 'rarm' : 'larm'}>
        <path d="M-7 11L-6 34Q0 43 6 35L8 11Z" fill={skin} />
        <g transform="translate(0 34)">
          <g data-joint={side === 1 ? 'rwrist' : 'lwrist'}>
            <path d="M-6-2Q-9 9-4 29L4 29L7 8L6-2Z" fill={keeper ? k.primary : skin} />
            <path d="M-5 0L-2 23L-4 27L-7 12Z" fill="#080c1f" opacity=".25" />
            <path
              d="M-5 27H5L7 35L4 43L0 42L-4 44L-6 36L-9 37L-9 33Z"
              transform={keeper ? 'translate(0 -10) scale(1.45)' : ''}
              fill={keeper ? '#effdff' : skin}
              stroke={keeper ? '#0b2040' : 'var(--shadow)'}
              strokeWidth="1"
            />
            <path d="M-5 26H5" stroke={keeper ? k.secondary : '#f4f7ff'} strokeWidth="5" />
            {keeper && <path d="M-6 35H6L3 44L-2 42Z" fill="#46bcfc" />}
          </g>
        </g>
        <path
          d="M-4-10Q12-10 11 19L-8 21L-11 2Z"
          fill={k.pattern === 'sleeves' ? k.secondary : k.primary}
        />
        <path d="M-4-10Q12-10 11 19L-8 21L-11 2Z" fill={shade} />
        <path
          d="M-7 18L11 16"
          stroke={k.pattern === 'sleeves' ? k.primary : k.secondary}
          strokeWidth="3"
        />
      </g>
    </g>
  )
}
export const Athlete = memo(function Athlete({
  team,
  keeper = false,
  back = false,
  alt = false,
  against,
}: {
  team: Team
  keeper?: boolean
  back?: boolean
  alt?: boolean
  against?: Team
}) {
  const id = useId(),
    k = kit(team, keeper, against)
  return (
    <g
      className="pd-athlete"
      data-team={team.id}
      data-color={k.primary}
      style={
        {
          '--skin': alt ? '#ac5531' : '#db8245',
          '--shadow': alt ? '#652536' : '#803634',
          '--lit': alt ? '#ffad68' : '#ffc576',
        } as CSSProperties
      }
    >
      <Shades id={id} />
      <Leg k={k} id={id} back={back} side={-1} />
      <Leg k={k} id={id} back={back} side={1} />
      <path d="M-21-6H21L19 13L0 21L-19 13Z" fill={k.shorts} />
      <g data-joint="upper">
        {keeper && <Jersey k={k} team={team} back={back} id={id} />}
        <Arm k={k} id={id} side={-1} keeper={keeper} />
        <Arm k={k} id={id} side={1} keeper={keeper} />
        {!keeper && <Jersey k={k} team={team} back={back} id={id} />}
        <Head id={id} alt={alt} back={back} />
      </g>
    </g>
  )
})
export function Model({
  team,
  alt = false,
  keeper = false,
}: {
  team: Team
  alt?: boolean
  keeper?: boolean
}) {
  return (
    <svg viewBox="-85 -138 170 261" className="pd-model" aria-hidden="true">
      <ellipse cx="0" cy="106" rx="58" ry="9" fill="#030719" opacity=".45" />
      <Athlete team={team} alt={alt} keeper={keeper} />
    </svg>
  )
}
