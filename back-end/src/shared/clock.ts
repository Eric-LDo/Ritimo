// Relógio injetável: os services pedem a hora a ele e os testes trocam por um relógio fixo
export interface Clock {
  now(): Date
}

export const systemClock: Clock = {
  now: () => new Date(),
}
