'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase/client'

/** A collection ordered by sortOrder, with a refresh after writes made through run(). */
export function useCollection<T extends { id: string }>(name: string) {
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const busy = useRef(false)

  const reload = useCallback(
    () => Promise.resolve()
      .then(() => getDocs(query(collection(db, name), orderBy('sortOrder'))))
      .then((snap) => {
        setItems(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T))
        setError('')
      })
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false)),
    [name],
  )

  async function run(fn: () => Promise<unknown>) {
    // A double tap on "Simpan" must not create the document twice.
    if (busy.current) return
    busy.current = true
    try {
      await fn()
      setError('')
      setLoading(true)
      await reload()
    } catch (e) {
      setError(errorText(e))
    } finally {
      busy.current = false
    }
  }

  useEffect(() => {
    reload()
  }, [reload])

  return { items, loading, error, setError, run }
}

/** Create (no id) or overwrite (id) a document. The id field itself is never stored. */
export async function saveDoc(name: string, id: string | undefined, data: Record<string, unknown>) {
  const rest = { ...data }
  delete rest.id
  if (id) await setDoc(doc(db, name, id), rest)
  else await addDoc(collection(db, name), rest)
}

export function removeDoc(name: string, id: string) {
  return deleteDoc(doc(db, name, id))
}

export function errorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  return msg.includes('permission') ? 'Akun ini tidak punya izin mengubah data.' : msg
}
