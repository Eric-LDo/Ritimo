type Props = {
  done: number
  total: number
  percent: number
}

// Barra da semana: largura igual ao percentual, cor sólida e sem barra quando está em 0%
export default function Progress({ done, total, percent }: Props) {
  return (
    <div className="flex w-full flex-col gap-3">
      <div
        role="progressbar"
        aria-label="Progresso da semana"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${percent}%`}
        className="h-2 overflow-hidden rounded-full bg-fill-1"
      >
        {percent > 0 && (
          <div className="h-full rounded-full bg-primary transition-[width] duration-fast" style={{ width: `${percent}%` }} />
        )}
      </div>
      <div className="flex justify-between gap-4 text-small text-text-muted">
        <p>Você completou {done} de {total} vezes nesta semana.</p>
        <span className="shrink-0 text-small-strong text-text">{percent}%</span>
      </div>
    </div>
  )
}
