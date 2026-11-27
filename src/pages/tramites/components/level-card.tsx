import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface LevelCardProps {
  step: number;
  title: string;
  subtitle: string;
  headerAction?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function LevelCard({
  step,
  title,
  subtitle,
  headerAction,
  footer,
  children,
  className,
}: LevelCardProps) {
  return (
    <section
      className={cn(
        "rounded-xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
            {step}
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        {headerAction}
      </div>
      <div className="mt-4 space-y-3">{children}</div>
      {footer ? <div className="mt-3 border-t border-border/70 pt-3">{footer}</div> : null}
    </section>
  );
}
