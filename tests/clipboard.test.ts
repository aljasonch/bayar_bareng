// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { copyText } from '@/lib/clipboard'

afterEach(() => vi.unstubAllGlobals())

const stubExec = (ok: boolean) => {
  let copied = ''
  document.execCommand = vi.fn(() => {
    copied = (document.activeElement as HTMLTextAreaElement).value
    return ok
  })
  return () => copied
}

test('uses the clipboard API when the browser has it', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  expect(await copyText('Bayar: Rp 10.000')).toBe(true)
  expect(writeText).toHaveBeenCalledWith('Bayar: Rp 10.000')
})

test('falls back to a selected textarea over plain HTTP, and cleans it up', async () => {
  vi.stubGlobal('navigator', {})
  const copied = stubExec(true)
  expect(await copyText('baris 1\nbaris 2')).toBe(true)
  expect(copied()).toBe('baris 1\nbaris 2')
  expect(document.querySelector('textarea')).toBeNull()
})

test('reports failure so the UI can say so', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } })
  stubExec(false)
  expect(await copyText('x')).toBe(false)
})
