"use client"

import { useEffect, useState } from "react"

export function useCountdown() {
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    if (remaining <= 0) return
    const id = window.setTimeout(() => setRemaining((current) => current - 1), 1000)
    return () => window.clearTimeout(id)
  }, [remaining])

  return {
    remaining,
    active: remaining > 0,
    start: (seconds: number) => setRemaining(seconds),
  }
}
