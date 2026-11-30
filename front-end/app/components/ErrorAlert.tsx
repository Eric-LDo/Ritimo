import type { ReactNode } from "react"
import Banner from "./Banner"

export default function ErrorAlert({ children }: { children: ReactNode }) {
  return <Banner tone="danger">{children}</Banner>
}
