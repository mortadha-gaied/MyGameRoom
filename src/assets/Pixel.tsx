import { t } from '../i18n'
const sprites = {
  cat: [
    '..kkk......kkk..',
    '..kpakk..kkapk..',
    '..kpapkkkkpapk..',
    '.kpaallllllaapk.',
    '.kpplpppppplppk.',
    'kppppppppppppppk',
    'kpkkkkkkkkkkkkpk',
    'kkddddddddddddkk',
    'kkddwwddddwwddkk',
    'kkddwwddddwwddkk',
    'kkddddddddddddkk',
    '.kkkkkkkkkkkkkk.',
    '..kppppppppppk..',
    '...kkkkkkkkkk...',
  ],
  bot: [
    '.......yy.......',
    '.......oo.......',
    '.......ww.......',
    '...tttttttttt...',
    '..twwwwwwwwwwt..',
    '..tmmmmmmmmmmt..',
    '..tmddddddddmt..',
    'yytddttddttddtyy',
    'yytddttddttddtyy',
    'ootddddddddddtoo',
    '..tmmmwwwwmmmt..',
    '..tmmmmmmmmmmt..',
    '...bbbbbbbbbb...',
    '......tttt......',
    '....bmmmmmmb....',
  ],
  target: [
    '..............mm..',
    '.............mmm..',
    '.....rrrrr..mmmmt.',
    '...rraaaaarrmttttt',
    '..raawwwwwmwmtttt.',
    '.rawwwrrrwmwwrtt..',
    '.rawrrrrrmrrwar...',
    'rawrrwwwmwrrwwr...',
    'rawrrwrmmwwrrwr...',
    'rawrrwrmrwwrrwr...',
    'rawrrwwwwwrrwwr...',
    '.rawrrrrrrrwwr....',
    '.rawwwrrrwwwar....',
    '..raawwwwwaar.....',
    '...rraaaaarr......',
    '.....rrrrr........',
  ],
  pair: [
    '...........aaaa...',
    '..........aawwaa..',
    '..yyyyy..aaarrrra.',
    '.yywwyyy.aakkakkr.',
    '.yyoooyy.arrrarrr.',
    '.yykkokk..arrarr..',
    '.yooyooy...rrrr...',
    '..yooyy..aaarrraa.',
    '...ooo..aaarrrraar',
    '.yyyoyyy.arrrrraar',
    'yyyoooyyy.rrrraarr',
    'yyooyooyy.rrrrrrr.',
    'yooyyyooy.........',
    'ooooooooo.........',
  ],
  swords: [
    'kk..............kk',
    'kwkk..........kkwk',
    'kwwkk........kkwwk',
    '.kwlkk......kklwk.',
    '.kwwlkk....kklwwk.',
    '..kwwlkk..kklwwk..',
    '...kwwlkkkklwwk...',
    '....kwwlkklwwk....',
    '.....kwwllwwk.....',
    '...kk.kwwwwk.kk...',
    '...kykkwwlkkkyk...',
    '....kykwwkwkyk....',
    '....kkywkkwykk....',
    '...kpkkykkykkpk...',
    '..kpk.kkyykk.kpk..',
    '.kyk...kkkk...kyk.',
    '.kk............kk.',
  ],
  door: [
    '......wwwwwwwww...',
    '......wlllllllw...',
    '......wl....plw...',
    '......wl...pplw...',
    '......wl..ppplw...',
    '....w.....ppplw...',
    '....ww....ppplw...',
    'wwwwwww...pyplw...',
    'wwwwwwww..ppplw...',
    'wwwwwww...ppplw...',
    '....ww....ppplw...',
    '....w.....ppplw...',
    '......wl..ppplw...',
    '......wl...pplw...',
    '......wwwwwwwww...',
  ],
}
const colors: Record<string, string> = {
  k: '#211631',
  l: '#d2ceff',
  p: '#b298ff',
  a: '#ff9bbc',
  w: '#fffbed',
  d: '#322657',
  y: '#ffe477',
  o: '#ffa33e',
  m: '#3addcc',
  t: '#9afff3',
  b: '#1499b6',
  r: '#ff557a',
}
export function Pixel({ name, size = 34 }: { name: keyof typeof sprites; size?: number }) {
  const grid = sprites[name],
    paths: Record<string, string> = {}
  grid.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '.') paths[c] = (paths[c] || '') + 'M' + x + ' ' + y + 'h1v1h-1z'
    })
  )
  return (
    <svg
      width={size}
      height={size}
      aria-hidden="true"
      viewBox={'0 0 ' + grid[0].length + ' ' + grid.length}
      shapeRendering="crispEdges"
      className={'pixel ' + name}
    >
      {Object.entries(paths).map(([c, d]) => (
        <path d={d} key={c} fill={colors[c]} />
      ))}
    </svg>
  )
}

const letters: Record<string, [number, string]> = {
  D: [9, 'M0 0H7V1H8V2H9V8H8V9H7V10H0Z M3 2V8H5V7H6V3H5V2Z'],
  I: [5, 'M0 0H5V2H4V8H5V10H0V8H1V2H0Z'],
  G: [9, 'M2 0H8V1H9V3H6V2H4V3H3V7H4V8H6V6H5V4H9V9H8V10H2V9H1V8H0V2H1V1H2Z'],
  T: [9, 'M0 0H9V2H6V10H3V2H0Z'],
  U: [9, 'M0 0H3V7H4V8H5V7H6V0H9V8H8V9H7V10H2V9H1V8H0Z'],
  E: [8, 'M0 0H8V2H3V4H7V6H3V8H8V10H0Z'],
  L: [8, 'M0 0H3V8H8V10H0Z'],
}
export function Logo() {
  let x = 1
  const title = t('home.digit')
  if (!/^[DIGTUEL ]+$/i.test(title)) return <h1 className="text-logo">{title}</h1>
  const paths = [...title.toUpperCase()].map((c, i) => {
    if (c === ' ') {
      x += 3
      return null
    }
    const [width, d] = letters[c]
    x += width + 1
    const gold = i > 4
    return (
      <g transform={'translate(' + (x - width - 1) + ' 1)'} key={i} fillRule="evenodd">
        <path d={d} stroke="#120d31" fill="#120d31" strokeWidth="1.5" transform="translate(0 1.45)" />
        <path d={d} stroke="#120d31" fill="#120d31" strokeWidth="1.5" />
        <path d={d} fill={gold ? '#c4502e' : '#7061ba'} transform="translate(0 1.45)" />
        <path d={d} fill={gold ? '#fa8334' : '#a79ee3'} transform="translate(0 .85)" />
        <path d={d} fill={gold ? 'url(#gold)' : 'url(#ice)'} />
      </g>
    )
  })
  return (
    <h1 className="logo" aria-label={title}>
      <svg aria-hidden="true" viewBox={'0 0 ' + x + ' 13.5'} shapeRendering="crispEdges">
        <defs>
          <linearGradient id="gold" x2="0" y2="1">
            <stop stopColor="#fff497" />
            <stop offset=".13" stopColor="#fff497" />
            <stop offset=".13" stopColor="#ffde60" />
            <stop offset=".55" stopColor="#ffce48" />
            <stop offset=".55" stopColor="#ffbc34" />
            <stop offset="1" stopColor="#ffad32" />
          </linearGradient>
          <linearGradient id="ice" x2="0" y2="1">
            <stop stopColor="white" />
            <stop offset=".55" stopColor="#fffcfa" />
            <stop offset=".55" stopColor="#eeebff" />
            <stop offset="1" stopColor="#d7d4ff" />
          </linearGradient>
        </defs>
        {paths}
      </svg>
    </h1>
  )
}
