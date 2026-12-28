import { useEffect, useState, type ReactNode } from 'react'
import { loadCatalog, type CatalogSnapshot } from '../data/catalogApi'
import { CatalogContext, type CatalogState } from '../hooks/useCatalog'

const emptyCatalog: CatalogSnapshot = { products: [], categories: [] }

/** Shares a single catalog snapshot across storefront routes and search suggestions. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<CatalogState>({ status: 'loading', snapshot: emptyCatalog })

  useEffect(() => {
    const controller = new AbortController()
    void loadCatalog(controller.signal).then(
      (snapshot) => {
        if (!controller.signal.aborted) setState({ status: 'ready', snapshot })
      },
      () => {
        if (!controller.signal.aborted) setState({ status: 'error', snapshot: emptyCatalog })
      },
    )
    return () => controller.abort()
  }, [attempt])

  /** Clears the failed state and starts a new request. */
  function retry() {
    setState({ status: 'loading', snapshot: emptyCatalog })
    setAttempt((current) => current + 1)
  }

  return <CatalogContext.Provider value={{ ...state, retry }}>{children}</CatalogContext.Provider>
}
