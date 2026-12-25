// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, test, vi } from 'vitest'
import AssignSheet from '@/components/flow/AssignSheet'
import { initialBill } from '@/lib/bill/reducer'
import { repriceForOutlet } from '@/lib/catalog/menu-item'
import { catalog } from '../scan/catalog-fixture'

test('a price typed by hand survives switching outlet', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  HTMLDialogElement.prototype.showModal ??= () => {}
  const item = { id: 'a', name: 'Mantan', price: 25000, assignees: [], catalog: { menuItemId: 'mantan', size: 'L' as const, modifierIds: [] } }
  const dispatch = vi.fn()
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(createElement(AssignSheet, { bill: { ...initialBill('kopken'), items: [item] }, dispatch, itemId: 'a', onClose: () => {} })))

  const price = document.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(price, '20.000')
    price.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const edited = dispatch.mock.calls[0][0].item
  expect(edited.price).toBe(20000)
  expect(repriceForOutlet([edited], catalog, 'mall')[0].price).toBe(20000)
})
