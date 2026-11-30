import type { ReactNode } from "react"
import { GuestOnly } from "@/app/components/AuthGate"

export default function CreateLayout({ children }: { children: ReactNode }) {
  return <GuestOnly>{children}</GuestOnly>
}
