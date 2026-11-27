import { useMemo, useState } from "react";
import { ChevronRight, Download, FolderPlus, Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { EstadoBadge } from "@/components/common/estado-badge";
import { SearchCombobox, type ComboOption } from "@/components/common/search-combobox";
import { BajaDialog } from "@/components/common/baja-dialog";
import { formatCurrency, formatDate, fullName } from "@/lib/format";
import { useData } from "@/lib/data/context";
import type { Accidentado, Adjunto, Gasto, Poliza, Siniestro } from "@/lib/types";
import { LevelCard } from "./components/level-card";
import { RecordActions } from "./components/record-actions";
import { DetalleDialog } from "./components/detalle-dialog";
import { PolizaDialog } from "./components/poliza-dialog";
import { AccidentadoDialog } from "./components/accidentado-dialog";
import { SiniestroDialog } from "./components/siniestro-dialog";
import { GastoDialog } from "./components/gasto-dialog";
import { GastosTable } from "./components/gastos-table";

type Modal =
  | { tipo: "poliza-form"; poliza?: Poliza }
  | { tipo: "poliza-detalle" }
  | { tipo: "accidentado-form"; accidentado?: Accidentado }
  | { tipo: "accidentado-detalle" }
  | { tipo: "siniestro-form"; siniestro?: Siniestro }
  | { tipo: "siniestro-detalle" }
  | { tipo: "gasto-form"; gasto?: Gasto }
  | { tipo: "baja"; nivel: "poliza" | "accidentado" | "siniestro" | "gasto"; gastoId?: string }
  | null;

export default function TramitesPage() {
  const {
    polizas,
    accidentados,
    siniestros,
    gastos,
    darDeBajaPoliza,
    darDeBajaAccidentado,
    darDeBajaSiniestro,
    darDeBajaGasto,
    restaurarPoliza,
    restaurarAccidentado,
    restaurarSiniestro,
    restaurarGasto,
    descargarAdjunto,
    cargando,
    error: errorCarga,
    recargar,
  } = useData();
  const [polizaId, setPolizaId] = useState<string | null>(null);
  const [accidentadoId, setAccidentadoId] = useState<string | null>(null);
  const [siniestroId, setSiniestroId] = useState<string | null>(null);
  const [verBajas, setVerBajas] = useState({ poliza: false, accidentado: false, siniestro: false, gasto: false });
  const [modal, setModal] = useState<Modal>(null);

  const poliza = polizas.find((p) => p.id === polizaId) ?? null;
  const accidentadosDePoliza = useMemo(
    () => accidentados.filter((a) => a.polizaId === polizaId),
    [accidentados, polizaId],
  );
  const accidentado = accidentadosDePoliza.find((a) => a.id === accidentadoId) ?? null;
  const siniestrosDeAccidentado = useMemo(
    () => siniestros.filter((s) => s.accidentadoId === accidentadoId),
    [siniestros, accidentadoId],
  );
  const siniestro = siniestrosDeAccidentado.find((s) => s.id === siniestroId) ?? null;
  const gastosDeSiniestro = useMemo(
    () => gastos.filter((g) => g.siniestroId === siniestroId),
    [gastos, siniestroId],
  );

  const opcionesPoliza: ComboOption[] = useMemo(
    () =>
      [...polizas]
        .filter((p) => verBajas.poliza || p.estado === "activo" || p.id === polizaId)
        .sort((a, b) => a.numero.localeCompare(b.numero))
        .map((p) => ({
          value: p.id,
          label: p.numero,
          meta: p.tomador ? `Tomador: ${p.tomador}` : p.compania,
          keywords: `${p.tomador} ${p.compania} ${p.ramo}`,
          baja: p.estado === "baja",
        })),
    [polizas, verBajas.poliza, polizaId],
  );

  const opcionesAccidentado: ComboOption[] = useMemo(
    () =>
      [...accidentadosDePoliza]
        .filter((a) => verBajas.accidentado || a.estado === "activo" || a.id === accidentadoId)
        .sort((a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`))
        .map((a) => ({
          value: a.id,
          label: `${fullName(a)} — DNI ${a.dni}`,
          meta: a.nacimiento ? `Nacimiento: ${formatDate(a.nacimiento)}` : "Sin fecha de nacimiento",
          keywords: a.dni,
          baja: a.estado === "baja",
        })),
    [accidentadosDePoliza, verBajas.accidentado, accidentadoId],
  );

  const opcionesSiniestro: ComboOption[] = useMemo(
    () =>
      [...siniestrosDeAccidentado]
        .filter((s) => verBajas.siniestro || s.estado === "activo" || s.id === siniestroId)
        .sort((a, b) => {
          if (a.altaMedica !== b.altaMedica) return a.altaMedica ? 1 : -1;
          return b.fecha.localeCompare(a.fecha);
        })
        .map((s) => ({
          value: s.id,
          label: s.numero,
          meta: `${formatDate(s.fecha)} · ${s.altaMedica ? "Con alta médica" : "Sin alta médica"}`,
          keywords: `${s.lugar} ${s.detalle}`,
          baja: s.estado === "baja",
        })),
    [siniestrosDeAccidentado, verBajas.siniestro, siniestroId],
  );

  const gastosVisibles = useMemo(
    () =>
      [...gastosDeSiniestro]
        .filter((g) => verBajas.gasto || g.estado === "activo")
        .sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [gastosDeSiniestro, verBajas.gasto],
  );

  const gastoCerrado = modal?.tipo === "baja" && modal.nivel === "gasto"
    ? gastos.find((g) => g.id === modal.gastoId) ?? null
    : null;

  const resumen = [
    { label: "Póliza", value: poliza?.numero },
    { label: "Tomador", value: poliza?.tomador },
    { label: "Accidentado", value: accidentado ? fullName(accidentado) : undefined },
    { label: "Siniestro", value: siniestro?.numero },
  ];

  function elegirPoliza(id: string) {
    setPolizaId(id);
    setAccidentadoId(null);
    setSiniestroId(null);
  }

  function elegirAccidentado(id: string) {
    setAccidentadoId(id);
    setSiniestroId(null);
  }

  const siniestrosDePoliza = useMemo(
    () => siniestros.filter((s) => accidentadosDePoliza.some((a) => a.id === s.accidentadoId)),
    [siniestros, accidentadosDePoliza],
  );
  const gastosDePoliza = useMemo(
    () => gastos.filter((g) => siniestrosDePoliza.some((s) => s.id === g.siniestroId)),
    [gastos, siniestrosDePoliza],
  );
  const gastosDeAccidentado = useMemo(() => {
    const ids = new Set(siniestrosDeAccidentado.map((s) => s.id));
    return gastos.filter((g) => ids.has(g.siniestroId));
  }, [gastos, siniestrosDeAccidentado]);

  async function confirmarBaja() {
    if (modal?.tipo !== "baja") return;
    const resultado =
      modal.nivel === "poliza" && polizaId
        ? await darDeBajaPoliza(polizaId)
        : modal.nivel === "accidentado" && accidentadoId
          ? await darDeBajaAccidentado(accidentadoId)
          : modal.nivel === "siniestro" && siniestroId
            ? await darDeBajaSiniestro(siniestroId)
            : modal.nivel === "gasto" && modal.gastoId
              ? await darDeBajaGasto(modal.gastoId)
              : { ok: false as const, message: "No hay un registro seleccionado." };
    if (!resultado.ok) toast.error(resultado.message ?? "No se pudo completar la operación.");
    else toast.success("Registro dado de baja. Queda disponible en el historial.");
  }

  async function restaurar(nivel: "poliza" | "accidentado" | "siniestro") {
    const resultado =
      nivel === "poliza" && polizaId
        ? await restaurarPoliza(polizaId)
        : nivel === "accidentado" && accidentadoId
          ? await restaurarAccidentado(accidentadoId)
          : nivel === "siniestro" && siniestroId
            ? await restaurarSiniestro(siniestroId)
            : { ok: false as const, message: "No hay un registro seleccionado." };
    if (!resultado.ok) toast.error(resultado.message ?? "No se pudo completar la operación.");
    else toast.success("Registro restaurado.");
  }

  async function restaurarGastoSeleccionado(gasto: Gasto) {
    const resultado = await restaurarGasto(gasto.id);
    if (!resultado.ok) toast.error(resultado.message ?? "No se pudo completar la operación.");
    else toast.success("Gasto restaurado.");
  }

  async function handleDescargar(adjunto: Adjunto) {
    const resultado = await descargarAdjunto(adjunto);
    if (!resultado.ok) toast.error(resultado.message ?? "No se pudo abrir el archivo.");
  }

  if (cargando) {
    return (
      <AppShell>
        <div className="space-y-4">
          <div className="h-7 w-56 animate-pulse rounded bg-muted" />
          <div className="h-4 w-80 animate-pulse rounded bg-muted" />
          <div className="mt-6 h-12 animate-pulse rounded-lg bg-muted" />
          <div className="h-36 animate-pulse rounded-xl bg-muted" />
          <div className="h-36 animate-pulse rounded-xl bg-muted" />
          <div className="h-36 animate-pulse rounded-xl bg-muted" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">Trámites</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">
            Seguimiento de siniestros
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Elegí la póliza, el accidentado y el siniestro para consultar o cargar sus gastos.
          </p>
        </div>
      </div>

      {errorCarga ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="text-xs text-destructive">{errorCarga}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void recargar()}>
            Reintentar
          </Button>
        </div>
      ) : null}

      {polizas.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-border bg-card/70 px-6 py-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft">
            <FolderPlus className="h-5 w-5 text-brand" />
          </div>
          <h2 className="mt-3 text-base font-semibold tracking-tight">
            Empezá con tu primera póliza
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Después vas a poder agregar accidentados, siniestros y gastos. Cada cuenta ve solo sus
            propios trámites.
          </p>
          <Button type="button" className="mt-4" onClick={() => setModal({ tipo: "poliza-form" })}>
            <Plus className="h-4 w-4" />
            Nueva póliza
          </Button>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-border/70 bg-card px-4 py-2.5 text-xs">
        <span className="font-medium text-muted-foreground">Trabajando en</span>
        {resumen.map((item, indice) => (
          <span key={item.label} className="inline-flex items-center gap-2">
            {indice > 0 ? <ChevronRight className="h-3 w-3 text-muted-foreground/60" /> : null}
            <span className="inline-flex items-center gap-1.5">
              <span className="text-muted-foreground">{item.label}:</span>
              <span className={item.value ? "font-medium text-foreground" : "text-muted-foreground/60"}>
                {item.value ?? "—"}
              </span>
            </span>
          </span>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        <LevelCard
          step={1}
          title="Póliza"
          subtitle="El punto de partida de cada trámite."
          headerAction={
            <Button type="button" variant="outline" size="sm" onClick={() => setModal({ tipo: "poliza-form" })}>
              <Plus className="h-4 w-4" />
              Nueva póliza
            </Button>
          }
          footer={
            poliza ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <EstadoBadge estado={poliza.estado} />
                <RecordActions
                  estado={poliza.estado}
                  onVer={() => setModal({ tipo: "poliza-detalle" })}
                  onEditar={() => setModal({ tipo: "poliza-form", poliza })}
                  onBaja={() => setModal({ tipo: "baja", nivel: "poliza" })}
                  onRestaurar={() => void restaurar("poliza")}
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Seleccioná una póliza para ver sus acciones.
              </p>
            )
          }
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <SearchCombobox
                ariaLabel="Seleccionar póliza"
                options={opcionesPoliza}
                value={polizaId}
                onChange={elegirPoliza}
                placeholder="Buscar póliza por número o tomador"
                searchPlaceholder="Número, tomador o compañía..."
                emptyText="No hay pólizas que coincidan."
              />
            </div>
            <div className="lg:w-52">
              <Input
                value={poliza?.compania ?? ""}
                disabled
                placeholder="Compañía"
                aria-label="Compañía de la póliza"
                className="h-11 bg-muted/40"
              />
            </div>
            <div className="flex items-center gap-2 lg:shrink-0">
              <Switch
                id="bajas-poliza"
                checked={verBajas.poliza}
                onCheckedChange={(value) => setVerBajas((prev) => ({ ...prev, poliza: value }))}
              />
              <Label htmlFor="bajas-poliza" className="whitespace-nowrap text-xs text-muted-foreground">
                Ver bajas
              </Label>
            </div>
          </div>
          {poliza ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {poliza.tomador ? <span>Tomador: {poliza.tomador}</span> : null}
              {poliza.ramo ? <span>Ramo: {poliza.ramo}</span> : null}
              <span>Franquicia: {formatCurrency(poliza.franquicia)}</span>
              <span>Límite: {formatCurrency(poliza.limite)}</span>
            </p>
          ) : null}
        </LevelCard>

        <LevelCard
          step={2}
          title="Accidentado"
          subtitle="Persona incluida en la póliza seleccionada."
          headerAction={
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!poliza || poliza.estado === "baja"}
              onClick={() => setModal({ tipo: "accidentado-form" })}
            >
              <Plus className="h-4 w-4" />
              Nuevo accidentado
            </Button>
          }
          footer={
            accidentado ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <EstadoBadge estado={accidentado.estado} />
                <RecordActions
                  estado={accidentado.estado}
                  onVer={() => setModal({ tipo: "accidentado-detalle" })}
                  onEditar={() => setModal({ tipo: "accidentado-form", accidentado })}
                  onBaja={() => setModal({ tipo: "baja", nivel: "accidentado" })}
                  onRestaurar={() => void restaurar("accidentado")}
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {poliza ? "Seleccioná un accidentado para ver sus acciones." : "Primero elegí una póliza."}
              </p>
            )
          }
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <SearchCombobox
                ariaLabel="Seleccionar accidentado"
                options={opcionesAccidentado}
                value={accidentadoId}
                onChange={elegirAccidentado}
                placeholder={poliza ? "Buscar por DNI o nombre" : "Primero elegí una póliza"}
                searchPlaceholder="DNI, nombre o apellido..."
                emptyText="No hay accidentados que coincidan."
                disabled={!poliza}
              />
            </div>
            <div className="lg:w-52">
              <Input
                value={accidentado ? fullName(accidentado) : ""}
                disabled
                placeholder="Nombre completo"
                aria-label="Nombre completo del accidentado"
                className="h-11 bg-muted/40"
              />
            </div>
            <div className="flex items-center gap-2 lg:shrink-0">
              <Switch
                id="bajas-accidentado"
                checked={verBajas.accidentado}
                onCheckedChange={(value) => setVerBajas((prev) => ({ ...prev, accidentado: value }))}
                disabled={!poliza}
              />
              <Label htmlFor="bajas-accidentado" className="whitespace-nowrap text-xs text-muted-foreground">
                Ver bajas
              </Label>
            </div>
          </div>
          {accidentado ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>DNI: {accidentado.dni}</span>
              <span>Nacimiento: {formatDate(accidentado.nacimiento)}</span>
              <span>
                {accidentado.dniFrente ? "DNI frente cargado" : "Sin DNI frente"} ·{" "}
                {accidentado.dniDorso ? "dorso cargado" : "sin dorso"}
              </span>
            </p>
          ) : null}
        </LevelCard>

        <LevelCard
          step={3}
          title="Siniestro"
          subtitle="Evento denunciado para el accidentado seleccionado."
          headerAction={
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!accidentado || accidentado.estado === "baja"}
              onClick={() => setModal({ tipo: "siniestro-form" })}
            >
              <Plus className="h-4 w-4" />
              Nuevo siniestro
            </Button>
          }
          footer={
            siniestro ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <EstadoBadge estado={siniestro.estado} />
                  {siniestro.altaMedica ? (
                    <Badge variant="outline" className="border-success/30 bg-success/5 text-[11px] font-medium text-success">
                      Con alta médica
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-destructive/30 bg-destructive/5 text-[11px] font-medium text-destructive">
                      Sin alta médica
                    </Badge>
                  )}
                </div>
                <RecordActions
                  estado={siniestro.estado}
                  onVer={() => setModal({ tipo: "siniestro-detalle" })}
                  onEditar={() => setModal({ tipo: "siniestro-form", siniestro })}
                  onBaja={() => setModal({ tipo: "baja", nivel: "siniestro" })}
                  onRestaurar={() => void restaurar("siniestro")}
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {accidentado ? "Seleccioná un siniestro para ver sus acciones." : "Primero elegí un accidentado."}
              </p>
            )
          }
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <SearchCombobox
                ariaLabel="Seleccionar siniestro"
                options={opcionesSiniestro}
                value={siniestroId}
                onChange={setSiniestroId}
                placeholder={accidentado ? "Buscar siniestro por número" : "Primero elegí un accidentado"}
                searchPlaceholder="Número, fecha o lugar..."
                emptyText="No hay siniestros que coincidan."
                disabled={!accidentado}
              />
            </div>
            <div className="lg:w-52">
              <Input
                value={siniestro ? formatDate(siniestro.fecha) : ""}
                disabled
                placeholder="Fecha del siniestro"
                aria-label="Fecha del siniestro"
                className="h-11 bg-muted/40"
              />
            </div>
            <div className="flex items-center gap-2 lg:shrink-0">
              <Switch
                id="bajas-siniestro"
                checked={verBajas.siniestro}
                onCheckedChange={(value) => setVerBajas((prev) => ({ ...prev, siniestro: value }))}
                disabled={!accidentado}
              />
              <Label htmlFor="bajas-siniestro" className="whitespace-nowrap text-xs text-muted-foreground">
                Ver bajas
              </Label>
            </div>
          </div>
          {siniestro ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>Fecha: {formatDate(siniestro.fecha)}</span>
              {siniestro.hora ? <span>Hora: {siniestro.hora} hs</span> : null}
              {siniestro.lugar ? <span>Lugar: {siniestro.lugar}</span> : null}
              <span>Registrado: {formatDate(siniestro.fechaIngreso)}</span>
            </p>
          ) : null}
        </LevelCard>
      </div>

      <div className="mt-4">
        <GastosTable
          gastos={gastosVisibles}
          franquicia={poliza?.franquicia ?? 0}
          verBajas={verBajas.gasto}
          onToggleBajas={(value) => setVerBajas((prev) => ({ ...prev, gasto: value }))}
          onNuevo={() => setModal({ tipo: "gasto-form" })}
          onEditar={(gasto) => setModal({ tipo: "gasto-form", gasto })}
          onBaja={(gasto) => setModal({ tipo: "baja", nivel: "gasto", gastoId: gasto.id })}
          onRestaurar={restaurarGastoSeleccionado}
          sinSiniestro={!siniestro}
          soloLectura={siniestro?.estado === "baja"}
        />
      </div>

      {modal?.tipo === "poliza-form" ? (
        <PolizaDialog
          poliza={modal.poliza}
          onClose={() => setModal(null)}
          onCreated={(id) => {
            setPolizaId(id);
            setAccidentadoId(null);
            setSiniestroId(null);
          }}
        />
      ) : null}

      {modal?.tipo === "accidentado-form" && poliza ? (
        <AccidentadoDialog
          polizaId={poliza.id}
          accidentado={modal.accidentado}
          onClose={() => setModal(null)}
          onCreated={(id) => {
            setAccidentadoId(id);
            setSiniestroId(null);
          }}
        />
      ) : null}

      {modal?.tipo === "siniestro-form" && accidentado ? (
        <SiniestroDialog
          accidentadoId={accidentado.id}
          siniestro={modal.siniestro}
          onClose={() => setModal(null)}
          onCreated={(id) => setSiniestroId(id)}
        />
      ) : null}

      {modal?.tipo === "gasto-form" && siniestro ? (
        <GastoDialog
          siniestroId={siniestro.id}
          gasto={modal.gasto}
          onClose={() => setModal(null)}
        />
      ) : null}

      {modal?.tipo === "poliza-detalle" && poliza ? (
        <DetalleDialog
          open
          onOpenChange={(open) => !open && setModal(null)}
          title={`Póliza ${poliza.numero}`}
          subtitle={poliza.compania || "Sin compañía informada"}
          items={[
            { label: "Número", value: poliza.numero },
            { label: "Ramo", value: poliza.ramo || "-" },
            { label: "Compañía", value: poliza.compania || "-" },
            { label: "Tomador", value: poliza.tomador || "-" },
            { label: "Franquicia", value: formatCurrency(poliza.franquicia) },
            { label: "Límite / tope", value: formatCurrency(poliza.limite) },
            { label: "Estado", value: <EstadoBadge estado={poliza.estado} /> },
            ...(poliza.fechaBaja ? [{ label: "Fecha de baja", value: formatDate(poliza.fechaBaja) }] : []),
          ]}
        />
      ) : null}

      {modal?.tipo === "accidentado-detalle" && accidentado ? (
        <DetalleDialog
          open
          onOpenChange={(open) => !open && setModal(null)}
          title={fullName(accidentado)}
          subtitle={`DNI ${accidentado.dni}`}
          items={[
            { label: "Nombre", value: accidentado.nombre },
            { label: "Apellido", value: accidentado.apellido },
            { label: "DNI", value: accidentado.dni },
            { label: "Nacimiento", value: formatDate(accidentado.nacimiento) },
            { label: "Estado", value: <EstadoBadge estado={accidentado.estado} /> },
            ...(accidentado.fechaBaja ? [{ label: "Fecha de baja", value: formatDate(accidentado.fechaBaja) }] : []),
          ]}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <DescargaDni
              titulo="DNI frente"
              adjunto={accidentado.dniFrente}
              onDescargar={handleDescargar}
            />
            <DescargaDni
              titulo="DNI dorso"
              adjunto={accidentado.dniDorso}
              onDescargar={handleDescargar}
            />
          </div>
        </DetalleDialog>
      ) : null}

      {modal?.tipo === "siniestro-detalle" && siniestro ? (
        <DetalleDialog
          open
          onOpenChange={(open) => !open && setModal(null)}
          title={`Siniestro ${siniestro.numero}`}
          subtitle={`${formatDate(siniestro.fecha)}${siniestro.hora ? ` · ${siniestro.hora} hs` : ""}`}
          items={[
            { label: "Número", value: siniestro.numero },
            { label: "Fecha del hecho", value: formatDate(siniestro.fecha) },
            { label: "Hora", value: siniestro.hora ? `${siniestro.hora} hs` : "-" },
            { label: "Lugar", value: siniestro.lugar || "-" },
            { label: "Alta médica", value: siniestro.altaMedica ? "Sí" : "No" },
            { label: "Registrado", value: formatDate(siniestro.fechaIngreso) },
            { label: "Estado", value: <EstadoBadge estado={siniestro.estado} /> },
            ...(siniestro.fechaBaja ? [{ label: "Fecha de baja", value: formatDate(siniestro.fechaBaja) }] : []),
          ]}
        >
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Detalle
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm">
              {siniestro.detalle || "Sin detalle cargado."}
            </p>
          </div>
        </DetalleDialog>
      ) : null}

      <BajaDialog
        open={modal?.tipo === "baja"}
        onOpenChange={(open) => !open && setModal(null)}
        title="Dar de baja el registro"
        description={descripcionBaja()}
        onConfirm={confirmarBaja}
      />
    </AppShell>
  );

  function descripcionBaja() {
    if (modal?.tipo !== "baja") return null;
    if (modal.nivel === "poliza" && poliza) {
      const acc = accidentadosDePoliza.filter((a) => a.estado === "activo").length;
      const sin = siniestrosDePoliza.filter((s) => s.estado === "activo").length;
      const gas = gastosDePoliza.filter((g) => g.estado === "activo").length;
      return (
        <span>
          La póliza <strong className="text-foreground">{poliza.numero}</strong> y sus {acc} accidentados,
          {" "}{sin} siniestros y {gas} gastos quedarán marcados como dados de baja.
        </span>
      );
    }
    if (modal.nivel === "accidentado" && accidentado) {
      const sin = siniestrosDeAccidentado.filter((s) => s.estado === "activo").length;
      const gas = gastosDeAccidentado.filter((g) => g.estado === "activo").length;
      return (
        <span>
          El accidentado <strong className="text-foreground">{fullName(accidentado)}</strong> y sus {sin}
          {" "}siniestros con {gas} gastos quedarán marcados como dados de baja.
        </span>
      );
    }
    if (modal.nivel === "siniestro" && siniestro) {
      const gas = gastosDeSiniestro.filter((g) => g.estado === "activo").length;
      return (
        <span>
          El siniestro <strong className="text-foreground">{siniestro.numero}</strong> y sus{" "}
          {gas} gastos quedarán marcados como dados de baja.
        </span>
      );
    }
    if (gastoCerrado) {
      return (
        <span>
          El gasto <strong className="text-foreground">{gastoCerrado.descripcion}</strong> de{" "}
          {formatCurrency(gastoCerrado.importe)} dejará de contarse en los totales.
        </span>
      );
    }
    return null;
  }
}

function DescargaDni({
  titulo,
  adjunto,
  onDescargar,
}: {
  titulo: string;
  adjunto: Adjunto | null;
  onDescargar: (adjunto: Adjunto) => void;
}) {
  if (!adjunto) {
    return (
      <div className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
        {titulo}: sin archivo cargado.
      </div>
    );
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="justify-start"
      onClick={() => onDescargar(adjunto)}
    >
      <Download className="h-3.5 w-3.5" />
      Descargar {titulo.toLowerCase()}
    </Button>
  );
}
