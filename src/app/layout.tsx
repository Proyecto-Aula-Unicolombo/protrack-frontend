import type { Metadata } from "next";
import "./globals.css";
import { ReactQueryProvider } from "@/modules/shared/providers/ReactQueryProvider";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "ProTrack — Plataforma de Entrega y Trazabilidad en Tiempo Real",
  description:
    "Plataforma B2B2C de logística de última milla con rastreo GPS en vivo, prueba de entrega verificable (POD), gestión de flota y analítica operativa.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="font-sans antialiased bg-slate-50 text-slate-900">
        <ReactQueryProvider>
          {children}
          <Toaster richColors position="top-right" closeButton />
        </ReactQueryProvider>
      </body>
    </html>
  );
}
