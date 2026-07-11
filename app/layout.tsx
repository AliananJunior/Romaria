import type { Metadata, Viewport } from "next";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Romaria — Excursões",
  description: "Organize sua romaria: escolha o assento e garanta seu lugar.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Romaria", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#2f5aa8", // azul mariano na barra do sistema quando instalado
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh antialiased">
        <header className="border-b border-mariano-100 bg-white">
          <div className="mx-auto flex max-w-4xl items-center gap-2 px-4 py-3">
            <span className="text-lg font-semibold text-mariano-700">Romaria</span>
            <span className="h-4 w-px bg-dourado-400" aria-hidden />
            <span className="text-sm text-mariano-500">excursões e romarias</span>
          </div>
        </header>
        <ToastProvider>
          <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
        </ToastProvider>
      </body>
    </html>
  );
}
