import Image from "next/image";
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
          <div className="flex items-center justify-center">
            <Image
              src="/brand/protrack-signal-logo-horizontal-light.png"
              alt={brandName}
              width={200}
              height={75}
              className="h-14 w-auto object-contain"
              priority
            />
          </div>
        )}
        {heading}
        {children}
      </div>
    </section>
  );
}
