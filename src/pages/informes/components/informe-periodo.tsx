import { useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet, Info } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate, safeFileName, todayIso } from "@/lib/format";
import { useData } from "@/lib/data/context";
import { construirFilasPeriodo } from "@/lib/informes/calculos";
import { construirInformePeriodo } from "@/lib/informes/workbooks";
import { guardarXlsx } from "@/lib/informes/save-xlsx";

export function InformePeriodo() {
  const { polizas, accidentados, siniestros, gastos } = useData();
  const [desde, setDesde] = useState(`${new Date().getFullYear()}-01-01`);
  const [hasta, setHasta] = useState(todayIso());
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [archivoTocado, setArchivoTocado] = useState(false);
  const [busy, setBusy] = useState(false);

  const errorFechas = !desde || !hasta
    ? "Completá la fecha de inicio y la de fin."
    : desde > hasta
      ? "La fecha de inicio no puede ser posterior a la de fin."
      : "";

  const filas = useMemo(
    () =>
      errorFechas
        ? []
        : construirFilasPeriodo({ polizas, accidentados, siniestros, gastos }, desde, hasta),
    [polizas, accidentados, siniestros, gastos, desde, hasta, errorFechas],
  );

  useEffect(() => {
    if (archivoTocado) return;
    setNombreArchivo(`siniestros-${desde || "inicio"}-a-${hasta || "fin"}.xlsx`);
  }, [desde, hasta, archivoTocado]);

  const puedeGenerar = !errorFechas && filas.length > 0 && !busy;

  async function generar() {
    setBusy(true);
    try {
      const buffer = await construirInformePeriodo(filas);
      const nombre = `${
        safeFileName(nombreArchivo.replace(/\.xlsx$/i, "")) || `siniestros-${desde}-a-${hasta}`
      }.xlsx`;
      const estado = await guardarXlsx(buffer, nombre);
      if (estado === "saved") toast.success("Informe guardado.");
      if (estado === "downloaded")
        toast.success("Informe descargado.", {
          description: "Este navegador no permite elegir la carpeta: se guardó en Descargas.",
        });
    } catch {
      toast.error("No se pudo generar el informe. Reintentá.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4">
        <section className="rounded-xl border border-border/80 bg-card p-4 sm:p-5">
          <h2 className="text-sm font-semibold tracking-tight">Período del siniestro</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Se incluye una fila por cada siniestro cuya fecha del hecho cae dentro del rango.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="periodo-desde" className="text-[13px] font-medium">
                Fecha de inicio <span className="text-destructive">*</span>
              </Label>
              <Input
                id="periodo-desde"
                type="date"
                value={desde}
                onChange={(event) => setDesde(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="periodo-hasta" className="text-[13px] font-medium">
                Fecha de fin <span className="text-destructive">*</span>
              </Label>
              <Input
                id="periodo-hasta"
                type="date"
                value={hasta}
                onChange={(event) => setHasta(event.target.value)}
              />
            </div>
          </div>
          {errorFechas ? (
            <p className="mt-3 text-xs font-medium text-destructive">{errorFechas}</p>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">
              {filas.length} siniestro{filas.length === 1 ? "" : "s"} en el período.
            </p>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold tracking-tight">Vista previa</h2>
            <span className="text-xs text-muted-foreground">
              {filas.length} fila{filas.length === 1 ? "" : "s"}
            </span>
          </div>
          {filas.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-muted-foreground">
              No hay siniestros con fecha dentro del período elegido.
            </p>
          ) : (
            <div className="max-h-[26rem] overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="whitespace-nowrap">Póliza</TableHead>
                    <TableHead className="min-w-[140px]">Tomador</TableHead>
                    <TableHead className="whitespace-nowrap">Siniestro</TableHead>
                    <TableHead className="min-w-[160px]">Siniestrado</TableHead>
                    <TableHead className="whitespace-nowrap">Fecha</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right whitespace-nowrap">A reintegrar</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Reintegrado</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Franquicia</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Saldo</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Límite</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filas.map((fila) => (
                    <TableRow key={fila.siniestroId}>
                      <TableCell className="whitespace-nowrap tabular-nums">{fila.polizaNumero}</TableCell>
                      <TableCell>{fila.tomador}</TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">{fila.siniestroNumero}</TableCell>
                      <TableCell>{fila.siniestrado}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(fila.fecha)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {fila.estado === "activo" ? "Activo" : "Dado de baja"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {formatCurrency(fila.total)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {formatCurrency(fila.reintegrado)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {formatCurrency(fila.franquicia)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                        {formatCurrency(fila.saldo)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {formatCurrency(fila.limite)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6">
        <section className="rounded-xl border border-border/80 bg-card p-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-brand" />
            <h2 className="text-sm font-semibold tracking-tight">Archivo a generar</h2>
          </div>
          <Label htmlFor="nombre-archivo-periodo" className="mt-4 block text-xs font-medium text-muted-foreground">
            Nombre del archivo
          </Label>
          <Input
            id="nombre-archivo-periodo"
            value={nombreArchivo}
            onChange={(event) => {
              setNombreArchivo(event.target.value);
              setArchivoTocado(true);
            }}
            placeholder="siniestros-2026-01-01-a-2026-06-30.xlsx"
            className="mt-1.5"
          />
          <Button type="button" className="mt-4 w-full" onClick={generar} disabled={!puedeGenerar}>
            <Download className="h-4 w-4" />
            {busy ? "Generando..." : "Generar Excel"}
          </Button>
          <div className="mt-3 flex gap-2 rounded-md bg-muted/60 px-3 py-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Al generar se abre el diálogo para elegir carpeta y nombre. Si tu navegador no lo
              permite, el archivo se descarga a Descargas con el nombre indicado.
            </p>
          </div>
        </section>
      </aside>
    </div>
  );
}
