import { useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet, Info } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { SearchCombobox, type ComboOption } from "@/components/common/search-combobox";
import { formatCurrency, formatDate, fullName, safeFileName } from "@/lib/format";
import { useData } from "@/lib/data/context";
import { calcularTotales, gastosParaInforme } from "@/lib/informes/calculos";
import { construirInformeSiniestro } from "@/lib/informes/workbooks";
import { guardarXlsx } from "@/lib/informes/save-xlsx";

export function InformeSiniestro() {
  const { polizas, accidentados, siniestros, gastos } = useData();
  const [siniestroId, setSiniestroId] = useState<string | null>(null);
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [archivoTocado, setArchivoTocado] = useState(false);
  const [busy, setBusy] = useState(false);

  const siniestro = siniestros.find((s) => s.id === siniestroId) ?? null;
  const accidentado = accidentados.find((a) => a.id === siniestro?.accidentadoId) ?? null;
  const poliza = polizas.find((p) => p.id === accidentado?.polizaId) ?? null;
  const gastosDelSiniestro = useMemo(
    () => gastos.filter((g) => g.siniestroId === siniestroId),
    [gastos, siniestroId],
  );

  useEffect(() => {
    if (archivoTocado) return;
    if (siniestro && accidentado) {
      setNombreArchivo(`${siniestro.numero}-${fullName(accidentado)}.xlsx`);
    } else {
      setNombreArchivo("");
    }
  }, [siniestro, accidentado, archivoTocado]);

  const opciones: ComboOption[] = useMemo(
    () =>
      siniestros.map((registro) => {
        const persona = accidentados.find((a) => a.id === registro.accidentadoId);
        const polizaDelSiniestro = polizas.find((p) => p.id === persona?.polizaId);
        return {
          value: registro.id,
          label: `${registro.numero} — ${persona ? fullName(persona) : "Sin accidentado"}`,
          meta: `${polizaDelSiniestro?.numero ?? "Sin póliza"} · ${formatDate(registro.fecha)}`,
          keywords: `${persona?.dni ?? ""} ${persona?.nombre ?? ""} ${persona?.apellido ?? ""} ${
            polizaDelSiniestro?.tomador ?? ""
          } ${registro.lugar}`,
          baja: registro.estado === "baja",
        };
      }),
    [siniestros, accidentados, polizas],
  );

  const filas = gastosParaInforme(gastosDelSiniestro);
  const totales = calcularTotales(gastosDelSiniestro, poliza?.franquicia ?? 0);
  const bajas = gastosDelSiniestro.filter((g) => g.estado === "baja").length;
  const puedeGenerar = Boolean(siniestro && accidentado && filas.length > 0) && !busy;

  async function generar() {
    if (!siniestro || !accidentado) return;
    setBusy(true);
    try {
      const buffer = await construirInformeSiniestro({
        poliza,
        accidentado,
        siniestro,
        gastos: gastosDelSiniestro,
      });
      const nombre = `${safeFileName(nombreArchivo.replace(/\.xlsx$/i, "")) || `${siniestro.numero}-${fullName(accidentado)}`}.xlsx`;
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
          <Label className="text-sm font-semibold" htmlFor="informe-siniestro">
            Siniestro a informar
          </Label>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Buscá por número de siniestro, nombre del siniestrado o DNI.
          </p>
          <div className="mt-3">
            <SearchCombobox
              ariaLabel="Buscar siniestro para el informe"
              options={opciones}
              value={siniestroId}
              onChange={(id) => {
                setSiniestroId(id);
                setArchivoTocado(false);
              }}
              placeholder="Elegí el número de siniestro o el nombre del siniestrado"
              searchPlaceholder="Número, nombre, DNI o tomador..."
              emptyText="No hay siniestros que coincidan."
            />
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold tracking-tight">Vista previa del informe</h2>
            {bajas > 0 ? (
              <Badge variant="outline" className="border-warning/40 bg-warning/5 text-[11px] text-warning">
                {bajas === 1
                  ? "1 gasto dado de baja no se incluye"
                  : `${bajas} gastos dados de baja no se incluyen`}
              </Badge>
            ) : null}
          </div>

          {!siniestro || !accidentado ? (
            <p className="px-5 py-12 text-center text-sm text-muted-foreground">
              Elegí un siniestro para ver los datos que se exportarán.
            </p>
          ) : (
            <div className="space-y-4 p-4 sm:p-5">
              <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Siniestrado
                  </p>
                  <p className="text-sm font-medium">{fullName(accidentado)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Siniestro
                  </p>
                  <p className="text-sm font-medium">{siniestro.numero}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Póliza
                  </p>
                  <p className="text-sm font-medium">{poliza?.numero ?? "-"}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Franquicia
                  </p>
                  <p className="text-sm font-medium">{formatCurrency(poliza?.franquicia ?? 0)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Límite
                  </p>
                  <p className="text-sm font-medium">{formatCurrency(poliza?.limite ?? 0)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Fecha del siniestro
                  </p>
                  <p className="text-sm font-medium">{formatDate(siniestro.fecha)}</p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-border/70">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[100px]">Fecha</TableHead>
                      <TableHead className="min-w-[200px]">Descripción</TableHead>
                      <TableHead className="text-right">Importe</TableHead>
                      <TableHead className="hidden text-right md:table-cell">Reintegrado</TableHead>
                      <TableHead className="hidden md:table-cell">F. reintegro</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filas.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                          Este siniestro no tiene gastos activos para informar.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filas.map((gasto) => (
                        <TableRow key={gasto.id}>
                          <TableCell className="whitespace-nowrap tabular-nums">
                            {formatDate(gasto.fecha)}
                          </TableCell>
                          <TableCell>{gasto.descripcion}</TableCell>
                          <TableCell className="whitespace-nowrap text-right tabular-nums">
                            {formatCurrency(gasto.importe)}
                          </TableCell>
                          <TableCell className="hidden whitespace-nowrap text-right tabular-nums md:table-cell">
                            {gasto.importeReintegrado > 0
                              ? formatCurrency(gasto.importeReintegrado)
                              : "—"}
                          </TableCell>
                          <TableCell className="hidden whitespace-nowrap md:table-cell">
                            {gasto.fechaReintegro ? formatDate(gasto.fechaReintegro) : "—"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 rounded-lg bg-muted/40 px-4 py-3 sm:grid-cols-3">
                <Total etiqueta="Total a reintegrar" valor={totales.total} />
                <Total etiqueta="Total reintegrado" valor={totales.reintegrado} />
                <Total etiqueta="Saldo a reintegrar" valor={totales.saldo} destacado />
              </div>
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
          <Label htmlFor="nombre-archivo" className="mt-4 block text-xs font-medium text-muted-foreground">
            Nombre del archivo
          </Label>
          <Input
            id="nombre-archivo"
            value={nombreArchivo}
            onChange={(event) => {
              setNombreArchivo(event.target.value);
              setArchivoTocado(true);
            }}
            placeholder="601033670205-Apellido Nombre.xlsx"
            className="mt-1.5"
            disabled={!siniestro}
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
          {siniestro && filas.length === 0 ? (
            <p className="mt-3 text-[11px] font-medium text-warning">
              No hay gastos activos: agregá al menos uno para poder exportar.
            </p>
          ) : null}
        </section>
      </aside>
    </div>
  );
}

function Total({
  etiqueta,
  valor,
  destacado = false,
}: {
  etiqueta: string;
  valor: number;
  destacado?: boolean;
}) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {etiqueta}
      </p>
      <p
        className={
          destacado
            ? "text-base font-semibold tabular-nums text-brand"
            : "text-base font-semibold tabular-nums"
        }
      >
        {formatCurrency(valor)}
      </p>
    </div>
  );
}
