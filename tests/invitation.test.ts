import { expect, it } from 'vitest'
import { invitationCode, invitationURL, pastedCode } from '../src/utils/invitation'

it('shares only the room at the current project path', () => {
  const invite = invitationURL('https://example.org/MyGameRoom/?other=value#old', 'K7M4P2')
  expect(invite).toBe('https://example.org/MyGameRoom/?room=K7M4P2')
  expect(invitationCode(invite)).toBe('K7M4P2')
})

it('accepts a pasted code or a full invitation and excludes invalid characters', () => {
  expect(pastedCode(' k7m4p2 ')).toBe('K7M4P2')
  expect(pastedCode('https://example.org/?room=k7m4p2')).toBe('K7M4P2')
  expect(pastedCode('https://example.org/?room=I0O1CD')).toBeNull()
  expect(pastedCode('https://example.org/')).toBeNull()
})
