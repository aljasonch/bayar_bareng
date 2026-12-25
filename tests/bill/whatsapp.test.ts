import { expect, test } from 'vitest'
import { whatsappText, whatsappUrl } from '@/lib/bill/whatsapp'
import { computeBill } from '@/lib/bill/compute'
import { initialBill } from '@/lib/bill/reducer'
import type { Bill } from '@/lib/types'

const bill: Bill = {
  ...initialBill('kopken'),
  date: '2026-11-15',
  outlet: 'mall',
  payerName: 'Jason',
  payerAccount: '123',
  people: [{ id: 'A', name: 'Jason' }, { id: 'B', name: 'Rina' }],
  items: [
    { id: '1', name: 'Mantan', detail: 'Large · No Ice', price: 60000, assignees: ['A'] },
    { id: '2', name: 'Roti', price: 40000, assignees: ['A', 'B'] },
  ],
  fees: { delivery: 10000, others: [] },
  appPromo: { kind: 'discountPct', pct: 10, max: 0, minSpend: 0 },
  paymentPromo: { kind: 'discountPct', pct: 10, max: 0, minSpend: 0 },
}

test('puts who pays how much, and to whom, before the breakdown', () => {
  expect(whatsappText(bill, computeBill(bill))).toBe(
    [
      '*Bilbil - Patungan Kopi Kenangan*',
      '15 November 2026 · Mall store',
      '',
      '*Transfer ke Jason*',
      'No. rekening: 123',
      '',
      '- Jason: Rp 69.300 (yang nalangin)',
      '- Rina: *Rp 20.700*',
      'Total Rp 90.000, sudah hemat Rp 20.000 dari promo',
      '',
      '*Rincian Jason*',
      '- Mantan (Large · No Ice): Rp 60.000',
      '- Roti, dibagi 2 orang: Rp 20.000',
      '- Promo aplikasi: -Rp 8.000',
      '- Ongkir & biaya: +Rp 5.000',
      '- Promo pembayaran: -Rp 7.700',
      'Jadi Rp 69.300',
      '',
      '*Rincian Rina*',
      '- Roti, dibagi 2 orang: Rp 20.000',
      '- Promo aplikasi: -Rp 2.000',
      '- Ongkir & biaya: +Rp 5.000',
      '- Promo pembayaran: -Rp 2.300',
      'Jadi Rp 20.700',
    ].join('\n'),
  )
})

test('payer name typed with stray spaces or other case keeps bold intact and is still recognised', () => {
  const b = { ...bill, payerName: ' jason ' }
  const t = whatsappText(b, computeBill(b))
  expect(t).toContain('*Transfer ke jason*')
  expect(t).toContain('- Jason: Rp 69.300 (yang nalangin)')
  const blank = { ...bill, payerName: '  ' }
  expect(whatsappText(blank, computeBill(blank))).not.toContain('Transfer ke')
})

test('without promo or payer the text has no transfer, outlet or savings line, and the url encodes it', () => {
  const b: Bill = { ...bill, mode: 'umum', payerName: undefined, appPromo: { kind: 'none' }, paymentPromo: { kind: 'none' } }
  const t = whatsappText(b, computeBill(b))
  expect(t.split('\n').slice(0, 6)).toEqual(['*Bilbil - Patungan*', '15 November 2026', '', '- Jason: *Rp 85.000*', '- Rina: *Rp 25.000*', 'Total Rp 110.000'])
  expect(whatsappUrl(b, computeBill(b))).toBe(`https://wa.me/?text=${encodeURIComponent(t)}`)
})
