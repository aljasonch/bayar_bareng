import type { BillItem, Catalog, IceLevel, MenuItem, Modifier, Outlet, Size, Sweetness } from '@/lib/types'

export const SIZES: Size[] = ['R', 'L', 'J']
export const SIZE_LABEL: Record<Size, string> = { R: 'Regular', L: 'Large', J: '1 Liter' }

export type MenuSelection = { item: MenuItem; size: Size; modifiers: Modifier[]; sweetness?: Sweetness; ice?: IceLevel }

export function buildMenuBillItem(sel: MenuSelection, outlet: Outlet, mallAdjustment: number): Omit<BillItem, 'id' | 'assignees'> {
  const base = sel.item.prices[sel.size] ?? 0
  const price = base + sel.modifiers.reduce((s, m) => s + m.price, 0) + (outlet === 'mall' ? mallAdjustment : 0)
  const detail = [
    SIZE_LABEL[sel.size],
    sel.ice && sel.ice !== 'Normal' ? sel.ice : '',
    sel.sweetness && sel.sweetness !== 'Normal' ? sel.sweetness : '',
    ...sel.modifiers.map((m) => `+${m.name}`),
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    name: sel.item.name,
    price,
    detail,
    catalog: { menuItemId: sel.item.id, size: sel.size, modifierIds: sel.modifiers.map((m) => m.id) },
  }
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Items whose name contains every word of the query, in any order, ignoring case and accents ("cafe" finds "Café"). */
export function searchMenu(menu: MenuItem[], query: string): MenuItem[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  return menu.filter((m) => words.every((w) => plain(m.name).includes(w)))
}

/** Recompute prices of menu-built items after the outlet (normal/mall) changes. Manual and scanned items stay as they are. */
export function repriceForOutlet(items: BillItem[], catalog: Catalog, outlet: Outlet): BillItem[] {
  const modifiers = catalog.modifierGroups.flatMap((g) => g.modifiers)
  return items.map((it) => {
    const ref = it.catalog
    const menuItem = ref && catalog.menu.find((m) => m.id === ref.menuItemId)
    if (!ref || !menuItem) return it
    const mods = ref.modifierIds.flatMap((id) => modifiers.filter((m) => m.id === id))
    // The admin removed this size or a modifier since: rebuilding would leave its price out.
    if (menuItem.prices[ref.size] == null || mods.length < ref.modifierIds.length) return it
    const rebuilt = buildMenuBillItem({ item: menuItem, size: ref.size, modifiers: mods }, outlet, catalog.outlet.mallAdjustment)
    return { ...it, price: rebuilt.price }
  })
}
