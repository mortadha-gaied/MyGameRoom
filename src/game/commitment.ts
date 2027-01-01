import { valid } from './numbers'
export function token() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('')
}

export async function commitment(match: string, digits: string, salt: string) {
  const input = new TextEncoder().encode(JSON.stringify(['digit-duel-v1', match, digits, salt]))
  const digest = await crypto.subtle.digest('SHA-256', input)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
export async function verify(match: string, digits: string, salt: string, hash: string) {
  return valid(digits) && (await commitment(match, digits, salt)) === hash
}
