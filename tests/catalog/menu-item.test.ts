import { describe, expect, test } from 'vitest'
import { buildMenuBillItem, repriceForOutlet, searchMenu } from '@/lib/catalog/menu-item'
import type { MenuItem, Modifier } from '@/lib/types'

const mantan: MenuItem = { id: 'm1', name: 'Kopi Kenangan Mantan', categoryId: 'c', prices: { R: 19000, L: 25000 }, sortOrder: 0 }
const shot: Modifier = { id: 'x1', name: 'Extra Shot', price: 3000, sortOrder: 0 }
const oat: Modifier = { id: 'x2', name: 'Oat Milk', price: 5000, sortOrder: 1 }

test('normal outlet price is the size price', () => {
  const item = buildMenuBillItem({ item: mantan, size: 'L', modifiers: [] }, 'normal', 2000)
  expect(item.price).toBe(25000)
  expect(item.name).toBe('Kopi Kenangan Mantan')
  expect(item.detail).toBe('Large')
  expect(item.catalog).toEqual({ menuItemId: 'm1', size: 'L', modifierIds: [] })
})

test('mall outlet adds the adjustment', () => {
  expect(buildMenuBillItem({ item: mantan, size: 'R', modifiers: [] }, 'mall', 2000).price).toBe(21000)
})

test('modifiers add their price and appear in detail; normal sweet/ice are omitted', () => {
  const item = buildMenuBillItem({ item: mantan, size: 'L', modifiers: [shot, oat], sweetness: 'Less Sugar', ice: 'Less Ice' }, 'normal', 2000)
  expect(item.price).toBe(33000)
  expect(item.detail).toBe('Large · Less Ice · Less Sugar · +Extra Shot · +Oat Milk')
  const plain = buildMenuBillItem({ item: mantan, size: 'R', modifiers: [], sweetness: 'Normal', ice: 'Normal' }, 'normal', 2000)
  expect(plain.detail).toBe('Regular')
})

test('repriceForOutlet recomputes catalog items and leaves manual/scanned items alone', () => {
  const catalog = {
    categories: [], menu: [mantan], outlet: { mallAdjustment: 2000, availableSizes: ['R', 'L', 'J'] as const },
    modifierGroups: [{ id: 'g', name: 'Add on', sortOrder: 0, modifiers: [shot] }],
  }
  const items = [
    { id: 'a', name: 'Mantan', price: 28000, assignees: ['p'], catalog: { menuItemId: 'm1', size: 'L' as const, modifierIds: ['x1'] } },
    { id: 'b', name: 'Roti', price: 10000, assignees: [] },
  ]
  const out = repriceForOutlet(items, { ...catalog, outlet: { ...catalog.outlet, availableSizes: [...catalog.outlet.availableSizes] } }, 'mall')
  expect(out[0].price).toBe(30000)
  expect(out[0].assignees).toEqual(['p'])
  expect(out[0].id).toBe('a')
  expect(out[1]).toBe(items[1])
})

test('an item whose size or modifier the admin removed keeps its price instead of getting cheaper', () => {
  const catalog = {
    categories: [], menu: [{ ...mantan, prices: { R: 19000 } }], outlet: { mallAdjustment: 2000, availableSizes: [] },
    modifierGroups: [{ id: 'g', name: 'Add on', sortOrder: 0, modifiers: [shot] }],
  }
  const noSize = { id: 'a', name: 'Mantan', price: 25000, assignees: [], catalog: { menuItemId: 'm1', size: 'L' as const, modifierIds: [] } }
  const noModifier = { id: 'b', name: 'Mantan', price: 24000, assignees: [], catalog: { menuItemId: 'm1', size: 'R' as const, modifierIds: ['x2'] } }
  expect(repriceForOutlet([noSize, noModifier], catalog, 'mall').map((i) => i.price)).toEqual([25000, 24000])
})

describe('searchMenu', () => {
  const menu = ['Café Malt Latte', 'Kopi Kenangan Mantan', 'Matcha Latte', 'Matcha Espresso'].map((name, i) => ({ id: String(i), name, categoryId: 'c', prices: { R: 1 }, sortOrder: i }))
  const names = (q: string) => searchMenu(menu, q).map((m) => m.name)

  test('ignores case, accents and extra spaces', () => {
    expect(names('  cafe  MALT ')).toEqual(['Café Malt Latte'])
  })
  test('needs every word, in any order, and matches partial words', () => {
    expect(names('latte mat')).toEqual(['Matcha Latte'])
    expect(names('mant')).toEqual(['Kopi Kenangan Mantan'])
  })
  test('returns nothing when no name matches', () => {
    expect(names('teh tarik')).toEqual([])
  })
})
