import { useEffect, useRef, useState } from 'react'

const DURATION = 550

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Rolls from the previous value to the new one. The first value, and people who avoid motion, get no roll. */
export function useRollingNumber(target: number): number {
  const [shown, setShown] = useState(target)
  const current = useRef(target)

  useEffect(() => {
    const from = current.current
    if (from === target) return
    let frame = 0
    const started = performance.now()
    const step = (time: number) => {
      const progress = prefersStill() ? 1 : Math.min(1, Math.max(0, (time - started) / DURATION))
      current.current = Math.round(from + (target - from) * (1 - (1 - progress) ** 3))
      setShown(current.current)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return shown
}
