const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export function formatRp(n: number): string {
  const s = `Rp ${fmt.format(Math.abs(Math.round(n)))}`
  return n < 0 ? `-${s}` : s
}

/** Caret position after regrouping: same distance from the end, never right after a separator so backspace always hits a digit. */
export function caretAfterFormat(formatted: string, fromEnd: number): number {
  const pos = Math.max(0, formatted.length - fromEnd)
  return formatted[pos - 1] === '.' ? pos - 1 : pos
}
