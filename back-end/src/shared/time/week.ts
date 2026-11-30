// Regras de calendário da semana de metas: dias no formato AAAA-MM-DD e semana de domingo a sábado

export function dayIn(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date)
}

export function addDays(day: string, amount: number): string {
  const [year, month, date] = day.split("-").map(Number)
  const value = new Date(Date.UTC(year!, month! - 1, date! + amount))
  return value.toISOString().slice(0, 10)
}

// Domingo e sábado da semana que contém o dia informado
export function weekOf(day: string): { start: string; end: string } {
  const [year, month, date] = day.split("-").map(Number)
  const weekday = new Date(Date.UTC(year!, month! - 1, date!)).getUTCDay()
  const start = addDays(day, -weekday)
  return { start, end: addDays(start, 6) }
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone })
    return true
  } catch {
    return false
  }
}
