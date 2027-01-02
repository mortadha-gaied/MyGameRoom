import { validate, type HigherRules } from './higher'
export function token() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('')
}

export async function commitment(match: string, digits: string, salt: string, rules?: HigherRules) {
  return hashPayload([rules ? 'higher-v1-' + rules.digits : 'digit-duel-v1', match, digits, salt])
}
export async function hashPayload(data: unknown) {
  const input = new TextEncoder().encode(JSON.stringify(data))
  const digest = await crypto.subtle.digest('SHA-256', input)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
export async function verify(
  match: string,
  digits: string,
  salt: string,
  hash: string,
  rules?: HigherRules
) {
  return validate(digits, rules) && (await commitment(match, digits, salt, rules)) === hash
}
