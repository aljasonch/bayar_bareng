// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest'
import { clearDraft, loadDraft, saveDraft } from '@/lib/storage/draft'
import { initialBill } from '@/lib/bill/reducer'

beforeEach(() => sessionStorage.clear())

test('round-trips the bill and step per mode', () => {
  const bill = { ...initialBill('kopken'), people: [{ id: 'A', name: 'Jason' }] }
  saveDraft({ bill, step: 'promo' })
  expect(loadDraft('kopken')).toEqual({ bill, step: 'promo' })
  expect(loadDraft('umum')).toBeNull()
})

test('malformed or wrong-mode drafts are ignored', () => {
  sessionStorage.setItem('bilbil-draft-kopken', '{oops')
  expect(loadDraft('kopken')).toBeNull()
  sessionStorage.setItem('bilbil-draft-kopken', JSON.stringify({ bill: { ...initialBill('umum') }, step: 'items' }))
  expect(loadDraft('kopken')).toBeNull()
})

test('blocked browser storage never throws, or the whole page goes blank', () => {
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError')
  }
  const spies = (['setItem', 'removeItem'] as const).map((m) => vi.spyOn(Storage.prototype, m).mockImplementation(blocked))
  expect(() => saveDraft({ bill: initialBill('umum'), step: 'items' })).not.toThrow()
  expect(() => clearDraft('umum')).not.toThrow()
  spies.forEach((s) => s.mockRestore())
})

test('clearDraft removes it', () => {
  saveDraft({ bill: initialBill('umum'), step: 'items' })
  clearDraft('umum')
  expect(loadDraft('umum')).toBeNull()
})
