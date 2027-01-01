export interface Score {
  exact: number
  misplaced: number
}
export function valid(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9][0-9]{3}$/.test(value) && new Set(value).size === 4
}
export function allowed(prefix: string, digit: string) {
  return (
    prefix.length < 4 &&
    /^\d$/.test(digit) &&
    !prefix.includes(digit) &&
    (prefix !== '' || digit !== '0')
  )
}
export function score(secret: string, guess: string): Score {
  let exact = 0,
    misplaced = 0
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) exact++
    else if (secret.includes(guess[i])) misplaced++
  }
  return { exact, misplaced }
}
export function same(a: Score, b: Score) {
  return a.exact === b.exact && a.misplaced === b.misplaced
}
export function outcome(own: Score, other?: Score) {
  if (own.exact === 4) return other?.exact === 4 ? 'draw' : 'win'
  if (other?.exact === 4) return 'loss'
  return null
}

export function randomIndex(size: number) {
  const limit = Math.floor(2 ** 32 / size) * size
  const word = new Uint32Array(1)
  do {
    crypto.getRandomValues(word)
  } while (word[0] >= limit)
  return word[0] % size
}
export function randomNumber() {
  const digits = [...'0123456789']
  let result = digits.splice(1 + randomIndex(9), 1)[0]
  while (result.length < 4) result += digits.splice(randomIndex(digits.length), 1)[0]
  return result
}
