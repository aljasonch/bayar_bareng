'use client'

import { useEffect, useState } from 'react'

const EVENT = 'bilbil-toast'

/** Show a short confirmation at the bottom of the screen. */
export const toast = (text: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: text }))

/** Lives once in the root layout. A new toast replaces the one on screen. */
export default function Toaster() {
  const [current, setCurrent] = useState<{ id: number; text: string } | null>(null)

  useEffect(() => {
    const show = (e: Event) => setCurrent((c) => ({ id: (c?.id ?? 0) + 1, text: (e as CustomEvent<string>).detail }))
    window.addEventListener(EVENT, show)
    return () => window.removeEventListener(EVENT, show)
  }, [])

  useEffect(() => {
    if (!current) return
    const t = setTimeout(() => setCurrent(null), 2800)
    return () => clearTimeout(t)
  }, [current])

  return (
    <div role="status" className="toast-region">
      {current && (
        <div key={current.id} className="toast anim-toast">
          {current.text}
        </div>
      )}
    </div>
  )
}
