import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ritmo — Metas semanais",
  description: "Cadastre suas metas da semana e acompanhe o seu ritmo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-br"
      className={`${inter.variable} h-full antialiased pt-4`}
    >
      <body className="min-h-full flex flex-col bg-bg" suppressHydrationWarning>{children}</body>
    </html>
  );
}
