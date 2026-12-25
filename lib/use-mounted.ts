'use client'

import { useSyncExternalStore } from 'react'

const noop = () => () => {}

/** False on the server and while hydrating, then true: for content that needs browser storage or random ids. */
export const useMounted = () => useSyncExternalStore(noop, () => true, () => false)
