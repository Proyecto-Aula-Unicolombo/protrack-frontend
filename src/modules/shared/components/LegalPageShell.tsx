import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface LegalPageShellProps {
  badge: string;
  title: string;
  subtitle: string;
  updatedAt?: string;
  children: ReactNode;
}

export function LegalPageShell({
  badge,
  title,
  subtitle,
  updatedAt = "22 de diciembre de 2026",
  children,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#17212B] flex flex-col">
      <header className="border-b border-[#DCE3EB] bg-white">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2 shrink-0">
            <Image
              src="/brand/protrack-signal-logo-horizontal-light.png"
              alt="ProTrack Signal"
              width={148}
              height={56}
              className="h-9 w-auto object-contain"
              priority
            />
          </Link>
          <nav
            aria-label="Navegación legal"
            className="flex flex-wrap items-center justify-end gap-4 text-sm font-medium text-[#526174]"
          >
            <Link href="/privacidad" className="hover:text-[#1763E6] transition-colors">
              Privacidad
            </Link>
            <Link href="/terminos" className="hover:text-[#1763E6] transition-colors">
              Términos
            </Link>
            <Link href="/soporte" className="hover:text-[#1763E6] transition-colors">
              Soporte
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-8 sm:py-12">
        <div className="mb-8">
          <span className="inline-flex items-center rounded-full bg-[#EAF1FF] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#1763E6]">
            {badge}
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#10243A] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[#526174]">
            {subtitle}
          </p>
          <p className="mt-2 text-xs font-medium text-[#64748B]">
            Última actualización: {updatedAt}
          </p>
        </div>

        <article className="rounded-xl border border-[#DCE3EB] bg-white p-6 sm:p-10 space-y-8 text-[15px] leading-7 text-[#17212B]">
          {children}
        </article>
      </main>

      <footer className="border-t border-[#DCE3EB] bg-white">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-5 py-6 text-sm text-[#526174] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            © {new Date().getFullYear()} ProTrack ·{" "}
            <a
              href="mailto:contacto@zekrost.com"
              className="font-medium text-[#1763E6] hover:underline"
            >
              contacto@zekrost.com
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/" className="hover:text-[#1763E6] transition-colors">
              Inicio
            </Link>
            <Link href="/privacidad" className="hover:text-[#1763E6] transition-colors">
              Privacidad
            </Link>
            <Link href="/terminos" className="hover:text-[#1763E6] transition-colors">
              Términos
            </Link>
            <Link href="/soporte" className="hover:text-[#1763E6] transition-colors">
              Soporte
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
