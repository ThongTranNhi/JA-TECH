import { useEffect, useState } from 'react'

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return reduced
}

export function useScrollState(threshold = 24) {
  const [state, setState] = useState<{
    scrolled: boolean
    pastHero: boolean
    direction: 'up' | 'down'
  }>({
    scrolled: false,
    pastHero: false,
    direction: 'up',
  })

  useEffect(() => {
    let lastY = window.scrollY
    let ticking = false

    const update = () => {
      const currentY = window.scrollY
      const diff = currentY - lastY
      const nextScrolled = currentY >= threshold
      const nextPastHero = currentY > 360

      setState((prev) => {
        let nextDirection = prev.direction
        if (currentY <= threshold) {
          nextDirection = 'up'
        } else if (diff > 6) {
          nextDirection = 'down'
        } else if (diff < -6) {
          nextDirection = 'up'
        }

        if (
          prev.scrolled === nextScrolled &&
          prev.pastHero === nextPastHero &&
          prev.direction === nextDirection
        ) {
          return prev
        }

        return {
          scrolled: nextScrolled,
          pastHero: nextPastHero,
          direction: nextDirection,
        }
      })

      lastY = currentY
      ticking = false
    }

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(update)
        ticking = true
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    update()
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])

  return state
}
