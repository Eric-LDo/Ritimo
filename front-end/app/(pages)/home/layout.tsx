import type { ReactNode } from "react"
import { RequireAuth } from "@/app/components/AuthGate"

export default function WeekLayout({ children }: { children: ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>
}
