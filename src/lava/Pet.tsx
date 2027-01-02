import { memo, useId } from 'react'
import type { Look } from './engine'
export type Mood = 'happy' | 'oops' | 'uneasy' | 'worried' | 'panic' | 'won' | 'lost'
const fur = {
  fox: ['#ff9d30', '#dc451a', '#692539'],
  kitten: ['#b59dff', '#7250c9', '#3a2367'],
  puppy: ['#eda359', '#b76138', '#753242'],
  rabbit: ['#fff6f0', '#e7a6b7', '#dc8da8'],
  panda: ['#fffce9', '#c7b6df', '#322745'],
  penguin: ['#4c529b', '#1d1738', '#2a2045'],
  hamster: ['#ffc35c', '#d37328', '#ba582b'],
  dragon: ['#65ead0', '#219b9c', '#15648c'],
  berry: ['#ff8bbb', '#ce327a', '#6e255c'],
  mint: ['#79f3bd', '#0ca392', '#175172'],
  sky: ['#86deff', '#4262d2', '#303283'],
}
export const Pet = memo(function Pet({ look, mood = 'happy' }: { look: Look; mood?: Mood }) {
  const { pet, color, item } = look,
    uid = useId()
  const [light, dark, deep] = fur[color === 'natural' ? pet : color]
  const url = (id: string) => 'url(#' + uid + id + ')'
  const p = pet === 'penguin',
    d = pet === 'dragon',
    k = pet === 'kitten',
    b = pet === 'panda',
    h = pet === 'hamster',
    r = pet === 'rabbit'
  const scare = mood === 'panic' || mood === 'lost',
    sad = mood === 'worried' || scare,
    laugh = mood === 'won',
    smile = laugh || mood === 'happy'
  const coat = url('fur'),
    cream = url('milk'),
    ink = '#321637'
  const sides = [-1, 1]
  return (
    <svg
      viewBox="0 0 160 164"
      className={'lr-pet lr-' + pet + ' mood-' + mood}
      aria-hidden="true"
      overflow="visible"
    >
      <defs>
        {[
          [light, dark, 'fur'],
          ['#fffef6', '#ffddba', 'milk'],
          ['#fff799', '#f57817', 'gold'],
          ['#7358ed', '#391982', 'hat'],
          ['#44305e', '#1c0e24', 'eyes'],
        ].map(([a, z, id]) => (
          <radialGradient key={id} id={uid + id} cx=".44" cy=".25" r=".82">
            <stop stopColor={a} />
            <stop offset=".46" stopColor={a} />
            <stop offset="1" stopColor={z} />
          </radialGradient>
        ))}
      </defs>
      <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
        {!p && !b && !h && (
          <g className="lr-tail">
            {d ? (
              <path fill={coat} d="M92 141Q139 163 154 94Q120 129 89 115Z" />
            ) : r ? (
              <circle cx="117" cy="130" r="15" fill={cream} />
            ) : k ? (
              <path
                d="M93 137Q143 151 141 101"
                fill="none"
                stroke={dark}
                strokeWidth="15"
                strokeLinecap="round"
              />
            ) : (
              <>
                <path fill={coat} d="M100 139Q163 157 155 85Q148 98 129 99Q102 102 100 139Z" />
                <path
                  d="M151 94Q155 123 137 134L138 122L128 127L132 113L121 109Q126 102 136 101Z"
                  fill={cream}
                  stroke="none"
                />
              </>
            )}
          </g>
        )}
        {d &&
          sides.map((n) => (
            <path
              key={n}
              transform={'translate(80 0) scale(' + n + ' 1)'}
              fill="#4ed9c8"
              d="M23 109Q52 84 73 93L66 102L76 112L63 114L67 126Q52 113 30 131Z"
            />
          ))}
        <ellipse cx="80" cy="119" rx="38" ry="36" fill={b ? deep : coat} />
        <ellipse cx="80" cy="129" rx="24" ry="24" stroke="none" fill={cream} />
        {sides.map((n) => (
          <g key={n} transform={'translate(80 0) scale(' + n + ' 1)'}>
            <g className="lr-paw">
              <ellipse
                cx="39"
                cy="112"
                rx="12.5"
                ry="18"
                transform="rotate(31 39 112)"
                fill={b ? deep : coat}
              />
              <path
                d="M34 123L37 120M40 125L43 122"
                strokeWidth="1.8"
                strokeLinecap="round"
                stroke={dark}
              />
            </g>
            <g transform="rotate(19 25 144)">
              <ellipse cx="25" cy="144" rx="15" ry="16" fill={p ? '#ff9d28' : cream} />
              {!p && (
                <g fill="#ee7d86" stroke="none">
                  <ellipse cx="25" cy="149" rx="7" ry="5.5" />
                  {[19, 25, 31].map((x) => (
                    <circle key={x} cx={x} cy={x === 25 ? 137 : 139} r="2.7" />
                  ))}
                </g>
              )}
            </g>
          </g>
        ))}
        {item === 'scarf' && (
          <path
            d="M42 94Q80 105 116 94L118 110L104 115L121 133L105 139L93 116Q72 122 42 110Z"
            fill="#fa3166"
          />
        )}
        <g className="lr-head">
          {sides.map((n) => (
            <g key={n} transform={'translate(80 0) scale(' + n + ' 1)'}>
              <g className="lr-ear">
                {r ? (
                  <>
                    <path d="M11 46Q11 -7 34 -6Q57 -2 35 49" fill={coat} />
                    <ellipse
                      cx="29"
                      cy="22"
                      rx="8"
                      ry="21"
                      fill="#ff9cad"
                      stroke="none"
                      transform="rotate(9 29 22)"
                    />
                  </>
                ) : b || h ? (
                  <>
                    <circle cx="42" cy="40" r="22" fill={b ? deep : coat} />
                    <circle cx="43" cy="39" r="13" fill={h ? '#ff998b' : '#554064'} stroke="none" />
                  </>
                ) : d ? (
                  <>
                    <path d="M26 40L45 9Q57 29 48 49" fill={url('gold')} />
                    <path d="M34 46L67 28Q63 61 44 66" fill={coat} />
                  </>
                ) : p ? null : pet === 'puppy' ? (
                  <path d="M24 35Q82 14 71 72Q68 94 52 80L33 45Z" fill={deep} />
                ) : (
                  <>
                    <path d="M12 44Q32 14 53 10Q68 28 51 69Z" fill={coat} />
                    <path d="M27 41L50 20Q56 38 49 52Z" fill="#ff969c" stroke={deep} strokeWidth="4" />
                  </>
                )}
              </g>
            </g>
          ))}
          <path
            d="M21 73Q20 29 71 28Q80 20 91 20L86 27Q136 29 139 72L145 80L139 81Q138 110 80 111Q22 110 21 81L15 80Z"
            fill={coat}
          />
          {p ? (
            <path
              d="M80 59C53 17 12 74 43 95Q80 119 117 95C148 74 107 17 80 59"
              fill={cream}
              stroke="none"
            />
          ) : (
            <path
              d="M23 74Q52 72 70 86Q80 90 90 86Q108 72 137 74Q141 108 80 109Q20 109 23 74"
              fill={cream}
              stroke="none"
            />
          )}
          {k && (
            <path
              d="M61 32L69 46L71 30M75 30L80 50L85 30M89 30L91 46L100 33"
              fill={dark}
              stroke="none"
            />
          )}
          {d && <path fill="#ffd24c" d="M71 37L80 16L89 37L80 45Z" />}
          {sides.map((n) => (
            <g key={n} transform={'translate(80 0) scale(' + n + ' 1)'}>
              {(b || (pet === 'puppy' && n === 1)) && (
                <ellipse
                  cx="27"
                  cy="68"
                  rx="20"
                  ry="22"
                  fill={deep}
                  stroke="none"
                  transform="rotate(-27 27 68)"
                />
              )}
              <ellipse cx="40" cy="86" rx="10" ry="5.7" fill="#ff8090" opacity=".82" stroke="none" />
              {k && <path d="M44 80L62 77M44 85L62 90" stroke={deep} strokeWidth="2" />}
              <g className="lr-eye">
                {laugh ? (
                  <path d="M15 73Q25 54 36 73" fill="none" strokeWidth="6" strokeLinecap="round" />
                ) : (
                  <>
                    <ellipse
                      cx="25"
                      cy="68"
                      rx={scare ? 16 : 13}
                      ry={scare ? 18 : 15}
                      strokeWidth="1.4"
                      fill="white"
                    />
                    <ellipse
                      cx="24"
                      cy="68"
                      rx={scare ? 8 : 11}
                      ry={scare ? 11 : 14}
                      fill={url('eyes')}
                      stroke="none"
                    />
                    <ellipse cx="24" cy="77" rx="6" ry="3" fill="#ac5d33" stroke="none" />
                    <circle cx="20" cy="62" r="4.3" fill="white" stroke="none" />
                    <circle cx="29" cy="69" r="2" fill="white" stroke="none" />
                  </>
                )}
              </g>
              <path
                d={sad ? 'M14 47Q24 54 32 48' : 'M16 47Q24 41 31 46'}
                stroke={b ? '#432345' : deep}
                strokeWidth="3.2"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          ))}
          {smile ? (
            <>
              <path d="M67 87Q80 91 93 87Q89 103 80 103Q71 103 67 87" fill="#54203e" strokeWidth="2" />
              <path d="M73 97Q79 89 87 97Q80 108 73 97" fill="#ff6482" stroke="none" />
            </>
          ) : mood === 'oops' || scare ? (
            <ellipse cx="80" cy="94" rx={scare ? 10 : 6} ry={scare ? 9 : 6} fill="#5b1541" />
          ) : (
            <path
              d={sad ? 'M70 96Q80 85 90 96' : 'M70 93L76 91L83 94L89 92'}
              fill="none"
              strokeLinecap="round"
            />
          )}
          {p ? (
            <path d="M69 83L80 76L91 83L80 91Z" fill="#ffb126" strokeWidth="2" />
          ) : d ? (
            <path d="M76 80h-2M84 80h2" strokeWidth="3" strokeLinecap="round" />
          ) : (
            <path d="M73 79Q80 76 87 79Q80 91 73 79" fill="#311c2c" strokeWidth="2" />
          )}
          {sad && (
            <path
              className="lr-tear"
              d="M131 39Q111 63 132 63Q147 60 131 39"
              fill="#7ceaff"
              strokeWidth="2"
            />
          )}
          {item === 'glasses' && (
            <g fill="#80dfff25" stroke="#33164b" strokeWidth="4">
              <circle cx="55" cy="69" r="20" />
              <circle cx="105" cy="69" r="20" />
              <path d="M75 66H85" />
            </g>
          )}
          {item === 'crown' && (
            <g>
              <path d="M54 35L49 7L69 19L80 0L91 19L111 7L106 35Z" fill={url('gold')} />
              <path d="M75 23L80 16L85 23L80 30Z" fill="#ff4b8b" strokeWidth="1.6" />
            </g>
          )}
          {item === 'cap' && (
            <path d="M39 36Q51 3 94 14Q115 16 126 35L95 35Q55 50 27 43Z" fill={url('hat')} />
          )}
          {item === 'bow' && (
            <g fill="#ff4170">
              <path d="M108 28Q78 0 82 31Q79 52 108 37Q134 58 135 28Q134 8 108 28Z" />
              <circle cx="108" cy="32" r="8" fill="#ffc52e" />
            </g>
          )}
          {item === 'star' && (
            <path
              d="M111 18L117 30L130 31L120 40L123 54L111 47L98 54L101 40L91 31L105 30Z"
              fill={url('gold')}
            />
          )}
        </g>
      </g>
    </svg>
  )
})
