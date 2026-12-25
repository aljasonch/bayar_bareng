'use client'

import { useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import FeesEditor from '@/components/flow/FeesEditor'
import PromoPicker from '@/components/flow/PromoPicker'
import BillMeta from '@/components/flow/BillMeta'
import ResultView from '@/components/flow/ResultView'
import { billReducer, initialBill, type BillAction } from '@/lib/bill/reducer'
import { computeBill } from '@/lib/bill/compute'
import { validateBill, type BillValidation } from '@/lib/bill/validate'
import { formatRp } from '@/lib/money'
import { clearDraft, loadDraft, saveDraft, type Step } from '@/lib/storage/draft'
import { useMounted } from '@/lib/use-mounted'
import type { Bill, BillMode, BillTotals, PromoCombo } from '@/lib/types'

export type FlowCtx = {
  bill: Bill
  dispatch: Dispatch<BillAction>
  totals: BillTotals
  validation: BillValidation
  goTo: (step: Step) => void
}

const STEPS: { id: Step; label: string }[] = [
  { id: 'items', label: 'Pesanan' },
  { id: 'promo', label: 'Promo & biaya' },
  { id: 'result', label: 'Tagihan' },
]

const indexOf = (step: Step) => STEPS.findIndex((s) => s.id === step)

type Props = {
  mode: BillMode
  title: ReactNode
  headerClassName?: string
  combos?: PromoCombo[]
  itemsStep: (ctx: FlowCtx) => ReactNode
}

export default function SplitFlow({ mode, title, headerClassName = '', combos, itemsStep }: Props) {
  // The draft (sessionStorage) brings the bill back after a reload or an accidental back gesture.
  const [bill, dispatch] = useReducer(billReducer, mode, (m: BillMode) => loadDraft(m)?.bill ?? initialBill(m))
  // `back` only picks the direction the next step slides in from.
  const [{ step, back }, setStep] = useReducer(
    (prev: { step: Step; back: boolean }, to: Step) => (to === prev.step ? prev : { step: to, back: indexOf(to) < indexOf(prev.step) }),
    mode,
    (m: BillMode) => ({ step: loadDraft(m)?.step ?? 'items', back: false }),
  )
  const totals = useMemo(() => computeBill(bill), [bill])
  const validation = useMemo(() => validateBill(bill), [bill])

  useEffect(() => {
    if (bill.people.length || bill.items.length) saveDraft({ bill, step })
    else clearDraft(bill.mode)
  }, [bill, step])

  const stepIndex = indexOf(step)

  // Each step has its own history entry, in order, so the phone's back gesture goes back one step instead of leaving.
  // Moving back in the app walks the same entries, and a restored draft gets the entries before it.
  // Keep Next's own history.state: it reloads the page on entries that lack it.
  useEffect(() => {
    const at = STEPS.findIndex((s) => s.id === history.state?.bilbilStep)
    if (at < 0) history.replaceState({ ...history.state, bilbilStep: 'items' }, '')
    const from = Math.max(at, 0)
    if (stepIndex < from) history.go(stepIndex - from)
    else STEPS.slice(from + 1, stepIndex + 1).forEach((s) => history.pushState({ ...history.state, bilbilStep: s.id }, ''))
  }, [stepIndex])

  useEffect(() => {
    // An unfinished bill (e.g. browser forward after "Nota baru") only has the items step.
    const onPop = (e: PopStateEvent) => setStep((validation.ok && (e.state?.bilbilStep as Step | undefined)) || 'items')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [validation.ok])

  const goTo = (s: Step) => {
    setStep(s)
    window.scrollTo({ top: 0 })
  }
  const ctx: FlowCtx = { bill, dispatch, totals, validation, goTo }
  // Client-only: the bill uses random ids, today's date and localStorage, none of which exist on the server.
  const mounted = useMounted()
  if (!mounted) return null

  return (
    <div className="pb-32">
      <header className={headerClassName}>
        <div className="mx-auto max-w-lg px-5 pt-5">
          <div className="flex items-center gap-2">
            {step === 'items' ? (
              <Link href="/" className="-ml-2 rounded-full p-2 opacity-80 hover:opacity-100" aria-label="Kembali ke beranda">
                <ArrowLeft size={20} />
              </Link>
            ) : (
              <button type="button" onClick={() => goTo(STEPS[stepIndex - 1].id)} className="-ml-2 rounded-full p-2 opacity-80 hover:opacity-100" aria-label="Langkah sebelumnya">
                <ArrowLeft size={20} />
              </button>
            )}
            <div className="text-lg font-semibold">{title}</div>
          </div>
          <nav aria-label="Langkah" className="mt-4 flex gap-1.5 pb-5">
            {STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                disabled={i > stepIndex}
                onClick={() => goTo(s.id)}
                aria-current={s.id === step ? 'step' : undefined}
                className="flex-1 text-left disabled:cursor-default"
              >
                <span className="step-track">
                  <span className={`step-fill ${i <= stepIndex ? '' : 'scale-x-0'}`} />
                </span>
                <span className={`mt-1.5 block text-xs ${s.id === step ? 'font-medium' : 'opacity-60'}`}>{s.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-5 pt-5">
        <div key={step} className={`anim-step ${back ? 'anim-step-back' : ''}`}>
          {step === 'items' && itemsStep(ctx)}
          {step === 'promo' && (
            <div className="space-y-8">
              {combos ? (
                <>
                  <PromoPicker {...ctx} combos={combos} />
                  <FeesEditor {...ctx} />
                </>
              ) : (
                <>
                  <FeesEditor {...ctx} />
                  <PromoPicker {...ctx} />
                </>
              )}
              <BillMeta {...ctx} />
            </div>
          )}
          {step === 'result' && (
            <ResultView
              bill={bill}
              totals={totals}
              onReset={() => {
                dispatch({ type: 'reset' })
                goTo('items')
              }}
            />
          )}
        </div>
      </main>

      {step !== 'result' && (
        <div className="sticky-bar">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted">
                {bill.people.length} orang · {bill.items.length} item
              </div>
              <div key={totals.paid} className="num anim-bump origin-left text-lg font-semibold">
                {formatRp(totals.paid)}
              </div>
            </div>
            {step === 'items' ? (
              <button type="button" className="btn-primary min-h-12" disabled={!validation.ok} onClick={() => goTo('promo')}>
                {validation.ok ? 'Lanjut ke promo' : validation.errors[0]}
              </button>
            ) : (
              <button type="button" className="btn-primary min-h-12" disabled={!validation.ok} onClick={() => goTo('result')}>
                Lihat tagihan
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
