// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeEach, expect, test, vi } from 'vitest'

const getDoc = vi.fn()
vi.mock('@/lib/firebase/client', () => ({ db: {}, auth: {} }))
vi.mock('firebase/firestore', async (original) => ({ ...(await original<object>()), doc: vi.fn(), getDoc }))

const { default: OutletConfigPage } = await import('@/app/admin/outlet/page')

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  document.body.innerHTML = '<div></div>'
})
const open = () => act(async () => createRoot(document.querySelector('div')!).render(createElement(OutletConfigPage)))

test('nothing can be saved until the real settings have loaded', async () => {
  getDoc.mockReturnValue(new Promise(() => {}))
  await open()
  expect(document.body.textContent).toContain('Memuat')
  expect(document.querySelector('button')).toBeNull()
})

test('a failed load shows the error and no form, so defaults never overwrite the real settings', async () => {
  getDoc.mockRejectedValue(new Error('client is offline'))
  await open()
  expect(document.body.textContent).toContain('client is offline')
  expect(document.querySelector('button')).toBeNull()
})

test('the form opens with the saved settings', async () => {
  getDoc.mockResolvedValue({ exists: () => true, data: () => ({ mallAdjustment: 3500, availableSizes: ['R'] }) })
  await open()
  expect(document.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!.value).toBe('3.500')
  expect(document.querySelectorAll('input:checked')).toHaveLength(1)
  expect(document.querySelector('button')!.textContent).toBe('Simpan')
})
