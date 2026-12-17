import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GoogleCopy",
  description: "Busca inteligente com a IA do GitHub",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
