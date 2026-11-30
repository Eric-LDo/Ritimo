import type { ReactNode } from "react"
import { RequireAuth } from "@/app/components/AuthGate"

export default function GoalsLayout({ children }: { children: ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>
}
