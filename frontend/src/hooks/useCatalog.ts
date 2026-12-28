import { createContext, useContext } from 'react'
import type { CatalogSnapshot } from '../data/catalogApi'

export type CatalogState = { status: 'loading' | 'ready' | 'error'; snapshot: CatalogSnapshot }

export const CatalogContext = createContext<(CatalogState & { retry: () => void }) | null>(null)

/** Reads the catalog snapshot and loading state for the storefront. */
export function useCatalog() {
  const catalog = useContext(CatalogContext)
  if (!catalog) throw new Error('useCatalog requires CatalogProvider')
  return catalog
}
