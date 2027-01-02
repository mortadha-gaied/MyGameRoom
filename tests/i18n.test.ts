import { it, expect } from 'vitest'
import { translate, languages, t, changeLanguage } from '../src/i18n'
it('falls back to English and interpolates quantities', () => {
  expect(translate('xx', 'numbers.round', { round: 7 })).toBe('Round 7')
  expect(translate('fr', 'results.rounds', { count: 2 })).toMatch(/2 /)
  expect(translate('en', 'results.rounds', { count: 1 })).toBe('1 round')
  expect(languages.ar.language.direction).toBe('rtl')
  changeLanguage('fr')
  expect(t('common.close')).toBe('Fermer')
  changeLanguage('ar')
  expect(t('numbers.round', { round: 11 })).toMatch(/\p{Script=Arabic}.*11/u)
  changeLanguage('en')
})
