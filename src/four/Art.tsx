import { useId } from 'react'

// Decorative miniature with its own bevels and reflections. All text is live UI.
export function FourArt() {
  const id = useId()
  const paint = (key: string) => 'url(#' + id + key + ')'
  const plate = ['.......', '....a..', '...aba.', '..abbab', '.abbaab', 'baaabba']
  const sparks = Array.from({ length: 92 }, (_, i) => ({
    x: (i * 137.8) % 640,
    y: (i * i * 33.13) % 360,
    size: i % 8 === 0 ? 2.1 : 0.85,
  }))
  return (
    <svg
      className="four-art"
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={id + 'sky'} cx="54%" cy="64%" r="74%">
          <stop stopColor="#bb76f9" />
          <stop offset=".44" stopColor="#643fcc" />
          <stop offset=".8" stopColor="#282573" />
          <stop offset="1" stopColor="#0d1244" />
        </radialGradient>
        <linearGradient id={id + 'plate'} x2=".85" y2="1">
          <stop stopColor="#aeaaff" />
          <stop offset=".25" stopColor="#7176ff" />
          <stop offset=".8" stopColor="#4733cf" />
          <stop offset="1" stopColor="#935bff" />
        </linearGradient>
        <linearGradient id={id + 'void'} x2=".2" y2="1">
          <stop stopColor="#191352" />
          <stop offset="1" stopColor="#4031ab" />
        </linearGradient>
        {(['a', 'b'] as const).map((key) => (
          <g key={key}>
            <radialGradient id={id + key} cx=".35" cy=".2" r=".85">
              <stop stopColor={key === 'a' ? '#ffdcc2' : '#d6fff5'} />
              <stop offset=".42" stopColor={key === 'a' ? '#ff745f' : '#49f7e2'} />
              <stop offset=".87" stopColor={key === 'a' ? '#f52251' : '#00afc4'} />
              <stop offset="1" stopColor={key === 'a' ? '#ff8981' : '#61ffff'} />
            </radialGradient>
            <g id={id + 'disc' + key}>
              <circle cy="2" r="17.7" fill={key === 'a' ? '#9b1244' : '#006087'} />
              <circle
                r="17"
                fill={paint(key)}
                stroke={key === 'a' ? '#ffb080' : '#b1ffff'}
                strokeWidth="1.05"
              />
              <circle cy=".6" r="12" stroke="#fff" strokeOpacity=".5" fill="none" />
              <circle
                r="12"
                fill="none"
                stroke={key === 'a' ? '#ad1a42' : '#006f8a'}
                strokeOpacity=".6"
              />
              <path
                d="M-13 -5Q-9 -16 4 -14"
                fill="none"
                stroke="white"
                strokeLinecap="round"
                strokeWidth="1.6"
              />
            </g>
          </g>
        ))}
        <path id={id + 'star'} d="M0-12 Q1-1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12" fill="#fffbd3" />
        <linearGradient id={id + 'ray'}>
          <stop stopColor="#b2f4ff" stopOpacity="0" />
          <stop offset=".7" stopColor="#ffb9ff" />
          <stop offset="1" stopColor="#fffffb" />
        </linearGradient>
      </defs>
      <path d="M0 0H640V360H0Z" fill={paint('sky')} />
      {sparks.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.size} fill="#c7bdff" />
      ))}
      <g transform="rotate(-21 320 180)" fill="none">
        <ellipse
          cx="320"
          cy="196"
          rx="355"
          ry="70"
          stroke="#dda2ff"
          strokeOpacity=".37"
          strokeWidth="15"
        />
        <ellipse cx="320" cy="199" rx="359" ry="75" stroke="#ffb2eb" strokeWidth="3" />
        {[28, 50, 108, 170, 272, 320].map((y) => (
          <path
            key={y}
            d={'M-70 ' + y + 'h740'}
            stroke={paint('ray')}
            strokeWidth={y % 4 ? 1 : 4}
            opacity=".6"
          />
        ))}
      </g>
      <g transform="translate(318 177) rotate(-10) scale(1 .925) translate(-162 -140)">
        <rect
          x="-6"
          y="13"
          width="324"
          height="281"
          rx="30"
          fill="#151044"
          stroke="#b561ff"
          strokeWidth="4"
        />
        <rect x="-3" y="7" width="324" height="281" rx="30" fill="#33228f" />
        <rect width="324" height="281" rx="29" fill={paint('plate')} stroke="#c9beff" strokeWidth="3" />
        {plate.map((line, y) =>
          Array.from(line, (c, x) => (
            <g key={x} transform={'translate(' + (33 + 43 * x) + ' ' + (33 + 43 * y) + ')'}>
              <circle cy="1.8" r="19.3" fill="#d3cfff" opacity=".6" />
              <circle r="19" fill={paint('void')} stroke="#3b2795" strokeWidth="1.5" />
              {c !== '.' && <use href={'#' + id + 'disc' + c} />}
            </g>
          ))
        )}
      </g>
      <g transform="translate(113 107) rotate(30) scale(2.05 2.93)">
        <use href={'#' + id + 'discb'} />
      </g>
      <g transform="translate(518 226) rotate(-29) scale(3.05 4.03)">
        <use href={'#' + id + 'disca'} />
      </g>
      <g transform="translate(334 41) rotate(18) scale(1.34)">
        <use href={'#' + id + 'disca'} />
      </g>
      {[
        [159, 185],
        [524, 54],
        [72, 271],
        [431, 129],
        [476, 195],
        [224, 54],
        [579, 139],
        [360, 309],
      ].map(([x, y]) => (
        <use key={x} href={'#' + id + 'star'} x={x} y={y} />
      ))}
    </svg>
  )
}
