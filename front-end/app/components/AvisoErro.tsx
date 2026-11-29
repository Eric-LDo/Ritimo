import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";

type Props = {
  children: ReactNode;
};

export default function AvisoErro({ children }: Props) {
  return (
    <div
      role="alert"
      className="flex w-full items-start gap-2 rounded-md bg-danger-bg px-4 py-3 text-caption text-text"
    >
      <CircleAlert className="ritmo-icon text-danger" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}