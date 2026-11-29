import type { Metadata } from "next";
import { PROYECTO } from "@/lib/proyecto";
import "./globals.css";

export const metadata: Metadata = {
  title: PROYECTO.negocio,
  // quitar al publicar la versión final
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-white text-neutral-900 antialiased">{children}</body>
    </html>
  );
}
