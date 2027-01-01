import { validCode } from '../multiplayer/protocol'

/** Retain the project hosting path while discarding unrelated query strings and fragments. */
export function invitationURL(page: string, code: string) {
  const url = new URL(page)
  url.search = ''
  url.hash = ''
  url.searchParams.set('room', code)
  return url.href
}

export function invitationCode(page: string) {
  return new URL(page).searchParams.get('room')?.trim().toUpperCase()
}

export function pastedCode(text: string) {
  const input = text.trim()
  let code = input.toUpperCase()
  if (/^https?:\/\//i.test(input)) {
    try {
      code = invitationCode(input) ?? ''
    } catch {
      return null
    }
  }
  return validCode(code) ? code : null
}
