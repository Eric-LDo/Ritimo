import type { ReactNode } from "react"
import { GuestOnly } from "@/app/components/AuthGate"

export default function ForgetLayout({ children }: { children: ReactNode }) {
  return <GuestOnly>{children}</GuestOnly>
}
