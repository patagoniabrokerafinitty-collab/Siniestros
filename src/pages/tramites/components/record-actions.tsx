import { Archive, Eye, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Estado } from "@/lib/types";

interface RecordActionsProps {
  estado: Estado;
  onVer: () => void;
  onEditar: () => void;
  onBaja: () => void;
  onRestaurar: () => void;
}

export function RecordActions({ estado, onVer, onEditar, onBaja, onRestaurar }: RecordActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="ghost" size="sm" onClick={onVer}>
        <Eye className="h-3.5 w-3.5" />
        Ver ficha
      </Button>
      {estado === "baja" ? (
        <Button type="button" variant="outline" size="sm" onClick={onRestaurar}>
          <RotateCcw className="h-3.5 w-3.5" />
          Restaurar
        </Button>
      ) : (
        <>
          <Button type="button" variant="outline" size="sm" onClick={onEditar}>
            <Pencil className="h-3.5 w-3.5" />
            Modificar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-warning hover:bg-warning/10 hover:text-warning"
            onClick={onBaja}
          >
            <Archive className="h-3.5 w-3.5" />
            Dar de baja
          </Button>
        </>
      )}
    </div>
  );
}
