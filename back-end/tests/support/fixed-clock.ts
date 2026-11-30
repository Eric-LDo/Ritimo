import type { Clock } from "../../src/shared/clock"

export class FixedClock implements Clock {
  private current: Date

  constructor(iso = "2026-11-26T15:00:00.000Z") {
    this.current = new Date(iso)
  }

  now() {
    return new Date(this.current)
  }

  set(iso: string) {
    this.current = new Date(iso)
  }

  advance(seconds: number) {
    this.current = new Date(this.current.getTime() + seconds * 1000)
  }
}
