import type { ReactNode } from "react";
import { cn } from "@/modules/shared/utils/cn";

type AuthLayoutProps = {
  children: ReactNode;
  brandName?: string;
  heading?: ReactNode;
  className?: string;
};

export function AuthLayout({ children, brandName, heading, className }: AuthLayoutProps) {
  return (
    <section
      className={cn(
        "flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-12",
        className
      )}
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-10 shadow-sm ring-1 ring-slate-100 space-y-6">
        {brandName && (
          <div className="flex items-center justify-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-black text-white">
              PT
            </span>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              {brandName}
            </span>
          </div>
        )}
        {heading}
        {children}
      </div>
    </section>
  );
}
