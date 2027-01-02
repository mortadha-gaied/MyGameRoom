export const stadiums = ['med', 'euro', 'night', 'classic', 'sunset'] as const
export type Stadium = (typeof stadiums)[number]
export const ground = (name: Stadium) => import.meta.env.BASE_URL + 'penalty-' + name + '.webp'
export const countries = ['TN', 'ES', 'DE', 'FR', 'IT', 'GB', 'NL', 'PT', 'EG', 'TR'] as const
type Country = (typeof countries)[number]
type Pattern = 'stripes' | 'hoops' | 'solid' | 'halves' | 'sash' | 'sleeves' | 'band'
export interface Kit {
  primary: string
  secondary: string
  shorts: string
  socks: string
  pattern: Pattern
  crestX: number
}
export interface Team extends Kit {
  id: string
  name: string
  country: Country
  keeper: string
  stars: readonly [number, number]
}
const white = '#f8fbff',
  black = '#171e32',
  red = '#ef2038',
  blue = '#0054ce',
  gold = '#ffce14',
  mint = '#15edb2',
  lime = '#c5fc22',
  pink = '#ff488c',
  violet = '#aa72ff',
  cyan = '#31dcff',
  orange = '#ff8a2e'
function club(
  id: string,
  name: string,
  country: Country,
  primary: string,
  secondary: string,
  pattern: Pattern,
  shorts: string,
  socks: string,
  keeper: string,
  stars: Team['stars'] = [0, 0]
): Team {
  return { id, name, country, primary, secondary, pattern, shorts, socks, keeper, stars, crestX: 12 }
}
// Original fan colors and designs. Keep this order in the picker, including filtered results.
export const clubs: Team[] = [
  club('EST', 'Espérance Sportive de Tunis', 'TN', '#ed1832', gold, 'stripes', black, red, mint, [3, 4]),
  club('CA', 'Club Africain', 'TN', red, white, 'hoops', white, red, cyan),
  club('CSS', 'Club Sportif Sfaxien', 'TN', black, white, 'stripes', black, white, lime),
  club('ESS', 'Étoile Sportive du Sahel', 'TN', '#e31432', white, 'solid', white, white, violet),
  club('FCB', 'FC Barcelona', 'ES', '#1648d9', '#ab1248', 'stripes', '#1739a5', '#1739a5', lime),
  club('RMA', 'Real Madrid', 'ES', white, '#e0ae4e', 'solid', white, white, mint),
  club('ATM', 'Atlético Madrid', 'ES', red, white, 'stripes', '#183f9c', red, cyan),
  club('BAY', 'Bayern Munich', 'DE', '#dc123c', white, 'solid', '#bd0e33', red, mint),
  club('BVB', 'Borussia Dortmund', 'DE', gold, black, 'sash', black, gold, violet),
  club('B04', 'Bayer Leverkusen', 'DE', black, red, 'band', black, black, orange),
  club('PSG', 'Paris Saint-Germain', 'FR', '#112966', red, 'band', '#152553', '#14265d', mint),
  club('OM', 'Olympique de Marseille', 'FR', white, '#42bef8', 'solid', white, white, orange),
  club('OL', 'Olympique Lyonnais', 'FR', white, '#205ac3', 'sash', white, blue, lime),
  club('ASM', 'AS Monaco', 'FR', red, white, 'sash', white, red, cyan),
  club('INT', 'Inter Milan', 'IT', blue, '#121623', 'stripes', black, blue, pink),
  club('ACM', 'AC Milan', 'IT', '#ed2032', '#191b26', 'stripes', white, black, lime),
  club('JUV', 'Juventus', 'IT', white, black, 'stripes', black, white, pink),
  club('NAP', 'Napoli', 'IT', '#20afff', white, 'solid', white, '#2aaff9', pink),
  club('ROM', 'AS Roma', 'IT', '#9e1236', '#ff992b', 'solid', '#841132', '#a91638', cyan),
  club('ARS', 'Arsenal', 'GB', '#e91732', white, 'sleeves', white, red, mint),
  club('MCI', 'Manchester City', 'GB', '#79ceff', white, 'solid', white, '#73bdec', orange),
  club('MUN', 'Manchester United', 'GB', '#de1830', black, 'solid', white, black, lime),
  club('LIV', 'Liverpool', 'GB', '#cc0f33', '#ffe599', 'solid', '#bd122e', '#d11930', lime),
  club('CHE', 'Chelsea', 'GB', '#1554de', white, 'solid', '#1042c6', white, orange),
  club('TOT', 'Tottenham Hotspur', 'GB', white, '#1c285e', 'sleeves', '#182355', white, violet),
  club('NEW', 'Newcastle United', 'GB', black, white, 'stripes', black, black, cyan),
  club('AJA', 'Ajax', 'NL', white, red, 'band', white, white, mint),
  club('SLB', 'Benfica', 'PT', red, white, 'solid', white, red, cyan),
  club('FCP', 'FC Porto', 'PT', '#074aca', white, 'stripes', blue, white, lime),
  club('SCP', 'Sporting CP', 'PT', '#008c59', white, 'hoops', black, '#008c59', pink),
  club('AHL', 'Al Ahly', 'EG', '#d21330', white, 'solid', black, red, cyan),
  club('GAL', 'Galatasaray', 'TR', '#c5193a', '#ffac12', 'halves', '#a31728', '#ffad14', mint),
  club('FEN', 'Fenerbahçe', 'TR', '#132754', gold, 'stripes', white, '#192e5f', pink),
]
export const findClub = (id: string) => clubs.find((c) => c.id === id)
export function kit(team: Team, keeper: boolean, shooter?: Team): Kit {
  if (!keeper) return team
  const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
  const distance = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]))
  const color =
    [team.keeper, mint, pink, lime, orange, violet].find(
      (c) => !shooter || [shooter.primary, shooter.secondary].every((v) => distance(c, v) > 125)
    ) || mint
  return {
    primary: color,
    secondary: '#112038',
    shorts: '#15213e',
    socks: color,
    pattern: 'sleeves',
    crestX: team.crestX,
  }
}
