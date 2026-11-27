import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Estado } from "@/lib/types";

export function EstadoBadge({ estado, className }: { estado: Estado; className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 border-transparent px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        estado === "activo"
          ? "bg-success/10 text-success"
          : "bg-warning/10 text-warning",
        className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          estado === "activo" ? "bg-success" : "bg-warning",
        )}
      />
      {estado === "activo" ? "Activo" : "Dado de baja"}
    </Badge>
  );
}
