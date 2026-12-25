'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Search, X } from 'lucide-react'
import PillGroup from '@/components/ui/PillGroup'
import Sheet from '@/components/ui/Sheet'
import Stepper from '@/components/ui/Stepper'
import { buildMenuBillItem, searchMenu, SIZE_LABEL } from '@/lib/catalog/menu-item'
import { formatRp } from '@/lib/money'
import type { BillItem, Catalog, IceLevel, MenuItem, Modifier, Outlet, Size, Sweetness } from '@/lib/types'

const SWEETNESS = (['Normal', 'Less Sugar', 'No Sugar'] as Sweetness[]).map((v) => ({ value: v, label: v }))
const ICE = (['Normal', 'Less Ice', 'No Ice'] as IceLevel[]).map((v) => ({ value: v, label: v }))

type Props = {
  personName: string
  catalog: Catalog
  outlet: Outlet
  onClose: () => void
  onAdd: (item: Omit<BillItem, 'id' | 'assignees'>, qty: number) => void
}

export default function MenuPicker({ personName, catalog, outlet, onClose, onAdd }: Props) {
  const [categoryId, setCategoryId] = useState(catalog.categories[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const [item, setItem] = useState<MenuItem | null>(null)
  const [size, setSize] = useState<Size>('R')
  const [mods, setMods] = useState<Modifier[]>([])
  const [sweetness, setSweetness] = useState<Sweetness>('Normal')
  const [ice, setIce] = useState<IceLevel>('Normal')
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(0)

  // List and detail share the sheet's scroll box: open a detail at the top, return to the same spot in the list.
  const view = useRef<HTMLDivElement>(null)
  const listTop = useRef(0)
  const scrollBox = () => view.current?.closest('.sheet-body')
  useLayoutEffect(() => {
    scrollBox()?.scrollTo(0, item ? 0 : listTop.current)
  }, [item])

  const sizesFor = (m: MenuItem) => catalog.outlet.availableSizes.filter((s) => m.prices[s] != null)
  const adj = outlet === 'mall' ? catalog.outlet.mallAdjustment : 0
  const searching = query.trim() !== ''
  // A search looks through every category.
  const shown = (searching ? searchMenu(catalog.menu, query) : catalog.menu.filter((m) => m.categoryId === categoryId)).filter((m) => sizesFor(m).length > 0)

  function search(q: string) {
    setQuery(q)
    scrollBox()?.scrollTo(0, 0)
  }

  function pick(m: MenuItem) {
    listTop.current = scrollBox()?.scrollTop ?? 0
    setItem(m)
    setSize(sizesFor(m)[0])
    setMods([])
    setSweetness('Normal')
    setIce('Normal')
    setQty(1)
  }

  function close() {
    setItem(null)
    onClose()
  }

  const built = item ? buildMenuBillItem({ item, size, modifiers: mods, sweetness, ice }, outlet, catalog.outlet.mallAdjustment) : null

  return (
    <Sheet
      tall
      open
      onOpenChange={(o) => !o && close()}
      title={item ? item.name : `Pesanan ${personName}`}
      description={
        item ? undefined : added ? (
          <span key={added} className="anim-pop inline-block text-accent">
            ✓ {added} item ditambahkan, pilih lagi atau tutup
          </span>
        ) : (
          'Pilih menu'
        )
      }
    >
      {!item ? (
        <div key="list" ref={view} className="pb-2">
          <div className="sticky top-0 z-10 -mx-5 space-y-3 bg-surface px-5 pb-3">
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input className="field px-10" enterKeyHint="search" placeholder="Cari menu" aria-label="Cari menu" value={query} onChange={(e) => search(e.target.value)} />
              {query && (
                <button type="button" className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink" onClick={() => search('')} aria-label="Hapus pencarian">
                  <X size={16} />
                </button>
              )}
            </div>
            {!searching && (
              <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5">
                {catalog.categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCategoryId(c.id)
                      scrollBox()?.scrollTo(0, 0)
                    }}
                    className={`shrink-0 rounded-full px-3.5 py-2 text-sm ${c.id === categoryId ? 'bg-accent text-onAccent' : 'bg-accentSoft text-ink'}`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <ul key={searching ? 'search' : categoryId} className="anim-rise divide-y divide-line">
            {shown.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => pick(m)} className="flex w-full items-center gap-3 py-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{m.name}</span>
                    <span className="mt-0.5 flex gap-1.5 text-xs text-accent">
                      {searching && <span className="text-muted">{catalog.categories.find((c) => c.id === m.categoryId)?.name}</span>}
                      {m.isNew && <span>Baru</span>}
                      {m.isBaristaChoice && <span>Barista choice</span>}
                      {m.isLimitedTime && <span>Terbatas</span>}
                    </span>
                  </span>
                  <span className="num text-sm text-muted">{formatRp((m.prices[sizesFor(m)[0]] ?? 0) + adj)}</span>
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="py-6 text-center text-sm text-muted">{searching ? `Menu "${query.trim()}" tidak ketemu. Coba kata lain.` : 'Belum ada menu di kategori ini.'}</li>}
          </ul>
        </div>
      ) : (
        <div key="detail" ref={view} className="anim-step space-y-5 pb-2">
          <button type="button" className="btn-ghost btn-sm -ml-3 -mt-2 px-3" onClick={() => setItem(null)}>
            <ArrowLeft size={16} /> Menu lain
          </button>
          <section>
            <h3 className="mb-2 text-sm text-muted">Ukuran</h3>
            <PillGroup options={sizesFor(item).map((s) => ({ value: s, label: `${SIZE_LABEL[s]} · ${formatRp((item.prices[s] ?? 0) + adj)}` }))} value={size} onChange={setSize} />
          </section>
          <section>
            <h3 className="mb-2 text-sm text-muted">Es</h3>
            <PillGroup options={ICE} value={ice} onChange={setIce} />
          </section>
          <section>
            <h3 className="mb-2 text-sm text-muted">Gula</h3>
            <PillGroup options={SWEETNESS} value={sweetness} onChange={setSweetness} />
          </section>
          {catalog.modifierGroups.map((g) => (
            <section key={g.id}>
              <h3 className="mb-2 text-sm text-muted">{g.name}</h3>
              <div className="flex flex-wrap gap-1.5">
                {g.modifiers.map((m) => {
                  const on = mods.some((x) => x.id === m.id)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setMods(on ? mods.filter((x) => x.id !== m.id) : [...mods, m])}
                      className={`pill ${on ? 'pill-soft' : ''}`}
                    >
                      {m.name} <span className="num text-xs opacity-70">+{formatRp(m.price)}</span>
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
          <div className="sticky bottom-0 -mx-5 flex items-center gap-3 border-t border-line bg-surface px-5 pt-3">
            <Stepper value={qty} onChange={setQty} label="Jumlah" />
            <button
              type="button"
              className="btn-primary flex-1"
              onClick={() => {
                if (built) onAdd(built, qty)
                setAdded(added + qty)
                setItem(null)
              }}
            >
              Tambah · <span className="num">{formatRp((built?.price ?? 0) * qty)}</span>
            </button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
