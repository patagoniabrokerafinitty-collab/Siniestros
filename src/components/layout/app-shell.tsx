import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  ClipboardList,
  FileSpreadsheet,
  LogOut,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navegacion = [
  { to: "/", label: "Trámites", icon: ClipboardList, end: true },
  { to: "/informes", label: "Informes", icon: FileSpreadsheet, end: false },
];

function NavItems({ compact = false }: { compact?: boolean }) {
  return (
    <nav className={cn("flex gap-1", compact ? "items-center" : "flex-col")}>
      {navegacion.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-2.5 rounded-lg text-sm font-medium transition-colors",
              compact ? "px-3 py-2" : "px-3 py-2.5",
              isActive
                ? "bg-brand-soft text-brand"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, cerrarSesion } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/80 bg-card lg:flex">
        <div className="flex items-center gap-3 px-5 pb-5 pt-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight">Trámites Seguros</p>
            <p className="text-xs text-muted-foreground">Seguimiento de siniestros</p>
          </div>
        </div>
        <div className="px-3">
          <NavItems />
        </div>
        <div className="mt-auto space-y-3 border-t border-border/70 p-3">
          <div className="flex items-center gap-2.5 px-1 py-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <UserRound className="h-4 w-4" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-medium">{user?.email ?? "Sesión iniciada"}</p>
              <p className="truncate text-[11px] text-muted-foreground">Datos privados</p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground"
            onClick={() => void cerrarSesion()}
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </Button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border/80 bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-brand-foreground">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold">Trámites Seguros</span>
        </div>
        <div className="flex items-center gap-1">
          <NavItems compact />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-muted-foreground"
            aria-label="Cerrar sesión"
            onClick={() => void cerrarSesion()}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
