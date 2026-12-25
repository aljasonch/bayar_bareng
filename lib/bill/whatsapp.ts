import { formatRp } from '@/lib/money'
import type { Bill, BillTotals, Person } from '@/lib/types'

export function formatBillDate(date: string): string {
  const d = new Date(`${date}T00:00:00`)
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Who pays how much and to whom comes first: WhatsApp hides the end of long messages. "- " at the line start is its bullet. */
export function whatsappText(bill: Bill, totals: BillTotals): string {
  const kopken = bill.mode === 'kopken'
  // Trimmed, because "*Jason *" does not turn bold in WhatsApp.
  const payer = bill.payerName?.trim()
  const account = bill.payerAccount?.trim()
  const nameOf = (person: Person) => person.name || 'Tanpa nama'
  const lines = [`*Bilbil - Patungan${kopken ? ' Kopi Kenangan' : ''}*`, `${formatBillDate(bill.date)}${kopken && bill.outlet === 'mall' ? ' · Mall store' : ''}`, '']

  if (payer) {
    lines.push(`*Transfer ke ${payer}*`)
    if (account) lines.push(`No. rekening: ${account}`)
    lines.push('')
  }

  bill.people.forEach((person, i) => {
    const amount = formatRp(totals.perPerson[i].final)
    const isPayer = !!payer && person.name.toLowerCase() === payer.toLowerCase()
    lines.push(`- ${nameOf(person)}: ${isPayer ? `${amount} (yang nalangin)` : `*${amount}*`}`)
  })
  const saved = totals.appDiscount + totals.paymentDiscount + totals.cashback
  lines.push(`Total ${formatRp(totals.perPerson.reduce((s, p) => s + p.final, 0))}${saved > 0 ? `, sudah hemat ${formatRp(saved)} dari promo` : ''}`)

  bill.people.forEach((person, i) => {
    const share = totals.perPerson[i]
    lines.push('', `*Rincian ${nameOf(person)}*`)
    for (const item of bill.items.filter((it) => it.assignees.includes(person.id))) {
      const n = item.assignees.length
      lines.push(`- ${item.name || 'Item'}${item.detail ? ` (${item.detail})` : ''}${n > 1 ? `, dibagi ${n} orang` : ''}: ${formatRp(Math.round(item.price / n))}`)
    }
    if (share.appDiscount > 0) lines.push(`- Promo aplikasi: -${formatRp(share.appDiscount)}`)
    if (share.fees > 0) lines.push(`- Ongkir & biaya: +${formatRp(share.fees)}`)
    if (share.paymentDiscount > 0) lines.push(`- Promo pembayaran: -${formatRp(share.paymentDiscount)}`)
    if (share.cashback > 0) lines.push(`- Cashback poin: -${formatRp(share.cashback)}`)
    lines.push(`Jadi ${formatRp(share.final)}`)
  })
  return lines.join('\n')
}

export function whatsappUrl(bill: Bill, totals: BillTotals): string {
  return `https://wa.me/?text=${encodeURIComponent(whatsappText(bill, totals))}`
}
