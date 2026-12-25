import { expect, test } from 'vitest'
import { caretAfterFormat, formatRp } from '@/lib/money'

test('formats rupiah with id-ID grouping and no decimals', () => {
  expect(formatRp(51500)).toBe('Rp 51.500')
  expect(formatRp(0)).toBe('Rp 0')
  expect(formatRp(-25000)).toBe('-Rp 25.000')
})

test('caret keeps its distance from the end when separators move', () => {
  expect(caretAfterFormat('1.345.000', 4)).toBe(5) // 1.345|.000
  expect(caretAfterFormat('12.250', 0)).toBe(6)
  expect(caretAfterFormat('125.000', 3)).toBe(3) // never right after a separator: 125|.000
  expect(caretAfterFormat('250', 6)).toBe(0) // leading zeros dropped
  expect(caretAfterFormat('', 4)).toBe(0)
})
