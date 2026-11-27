import { Pencil, Plus, RotateCcw, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Gasto } from "@/lib/types";

interface GastosTableProps {
  gastos: Gasto[];
  franquicia: number;
  verBajas: boolean;
  onToggleBajas: (value: boolean) => void;
  onNuevo: () => void;
  onEditar: (gasto: Gasto) => void;
  onBaja: (gasto: Gasto) => void;
  onRestaurar: (gasto: Gasto) => void;
  sinSiniestro: boolean;
  soloLectura?: boolean;
}

export function GastosTable({
  gastos,
  franquicia,
  verBajas,
  onToggleBajas,
  onNuevo,
  onEditar,
  onBaja,
  onRestaurar,
  sinSiniestro,
  soloLectura = false,
}: GastosTableProps) {
  const visibles = gastos.filter((gasto) => verBajas || gasto.estado === "activo");
  const activos = gastos.filter((gasto) => gasto.estado === "activo");
  const total = activos.reduce((suma, gasto) => suma + gasto.importe, 0);
  const reintegrado = activos.reduce((suma, gasto) => suma + gasto.importeReintegrado, 0);
  const saldo = total - franquicia - reintegrado;
  const cantidadBajas = gastos.length - activos.length;

  return (
    <section className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold tracking-tight">Gastos del siniestro</h2>
          <Badge variant="secondary" className="rounded-full px-2 py-0 text-[11px] font-semibold">
            {activos.length}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch
              id="ver-gastos-baja"
              checked={verBajas}
              onCheckedChange={onToggleBajas}
              disabled={cantidadBajas === 0 && !verBajas}
            />
            <Label htmlFor="ver-gastos-baja" className="text-xs text-muted-foreground">
              Ver dados de baja{cantidadBajas > 0 ? ` (${cantidadBajas})` : ""}
            </Label>
          </div>
          <Button type="button" size="sm" onClick={onNuevo} disabled={sinSiniestro || soloLectura}>
            <Plus className="h-4 w-4" />
            Agregar gasto
          </Button>
        </div>
      </div>

      {sinSiniestro ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">
          Elegí una póliza, un accidentado y un siniestro para ver y cargar sus gastos.
        </p>
      ) : visibles.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">
          Todavía no hay gastos registrados en este siniestro.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[100px]">Fecha</TableHead>
                <TableHead className="min-w-[220px]">Descripción</TableHead>
                <TableHead className="hidden min-w-[180px] md:table-cell">Nota</TableHead>
                <TableHead className="text-right">Importe</TableHead>
                <TableHead className="text-right">Reintegrado</TableHead>
                <TableHead className="hidden w-[120px] sm:table-cell">F. reintegro</TableHead>
                <TableHead className="w-[96px] text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibles.map((gasto) => {
                const dadaDeBaja = gasto.estado === "baja";
                return (
                  <TableRow key={gasto.id} className={cn(dadaDeBaja && "bg-muted/40 text-muted-foreground")}>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {formatDate(gasto.fecha)}
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className={cn("font-medium", dadaDeBaja && "line-through decoration-muted-foreground/40")}>
                          {gasto.descripcion}
                        </span>
                        {dadaDeBaja ? (
                          <Badge
                            variant="outline"
                            className="border-warning/40 bg-warning/10 text-[10px] font-semibold uppercase text-warning"
                          >
                            Baja {gasto.fechaBaja ? formatDate(gasto.fechaBaja) : ""}
                          </Badge>
                        ) : null}
                      </span>
                    </TableCell>
                    <TableCell className="hidden max-w-[240px] truncate text-sm text-muted-foreground md:table-cell">
                      {gasto.nota || "-"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {formatCurrency(gasto.importe)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {gasto.importeReintegrado > 0 ? formatCurrency(gasto.importeReintegrado) : "—"}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap sm:table-cell">
                      {gasto.fechaReintegro ? formatDate(gasto.fechaReintegro) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {soloLectura ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                      <div className="flex items-center justify-end gap-1">
                        {dadaDeBaja ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Restaurar ${gasto.descripcion}`}
                            onClick={() => onRestaurar(gasto)}
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        ) : (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Modificar ${gasto.descripcion}`}
                              onClick={() => onEditar(gasto)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-warning hover:bg-warning/10 hover:text-warning"
                              aria-label={`Dar de baja ${gasto.descripcion}`}
                              onClick={() => onBaja(gasto)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {!sinSiniestro ? (
        <div className="grid gap-4 border-t border-border/70 bg-muted/20 px-4 py-4 sm:grid-cols-3 sm:px-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Total a reintegrar
            </p>
            <p className="mt-0.5 text-base font-semibold tabular-nums">{formatCurrency(total)}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Total reintegrado
            </p>
            <p className="mt-0.5 text-base font-semibold tabular-nums">{formatCurrency(reintegrado)}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Saldo a reintegrar
            </p>
            <p className="mt-0.5 text-base font-semibold tabular-nums text-brand">
              {formatCurrency(saldo)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Total − franquicia ({formatCurrency(franquicia)}) − reintegrado
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
