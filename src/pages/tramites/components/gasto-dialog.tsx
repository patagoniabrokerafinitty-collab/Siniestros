import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/form-field";
import { formatCurrency, formatNumberInput, parseAmount, todayIso } from "@/lib/format";
import { useData } from "@/lib/data/context";
import type { Gasto } from "@/lib/types";

interface GastoDialogProps {
  siniestroId: string;
  gasto?: Gasto;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

export function GastoDialog({ siniestroId, gasto, onClose, onCreated }: GastoDialogProps) {
  const { crearGasto, actualizarGasto } = useData();
  const [fecha, setFecha] = useState(gasto?.fecha ?? todayIso());
  const [descripcion, setDescripcion] = useState(gasto?.descripcion ?? "");
  const [importe, setImporte] = useState(gasto ? formatNumberInput(gasto.importe) : "");
  const [reintegrado, setReintegrado] = useState(
    gasto?.importeReintegrado ? formatNumberInput(gasto.importeReintegrado) : "",
  );
  const [nota, setNota] = useState(gasto?.nota ?? "");
  const [fechaReintegro, setFechaReintegro] = useState(gasto?.fechaReintegro ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);

  const importeNum = parseAmount(importe) ?? 0;
  const reintegradoNum = reintegrado.trim() ? parseAmount(reintegrado) ?? 0 : 0;
  const saldo = useMemo(() => Math.max(importeNum - reintegradoNum, 0), [importeNum, reintegradoNum]);
  const reintegraAlgo = reintegradoNum > 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const siguientes: Record<string, string> = {};
    const importeValido = parseAmount(importe);
    if (!fecha) siguientes.fecha = "Ingresá la fecha del gasto.";
    if (!descripcion.trim()) siguientes.descripcion = "Ingresá la descripción.";
    if (importeValido === null || importeValido < 0)
      siguientes.importe = "El importe debe ser un número igual o mayor que cero.";
    if (reintegrado.trim() && (reintegradoNum < 0 || reintegradoNum > importeNum))
      siguientes.reintegrado = "No puede superar el importe del gasto.";
    if (reintegraAlgo && !fechaReintegro) siguientes.fechaReintegro = "Indicá la fecha de reintegro.";

    setErrors(siguientes);
    if (Object.keys(siguientes).length > 0) return;

    setBusy(true);
    setGeneral("");
    const payload = {
      fecha,
      descripcion,
      importe: importeValido ?? 0,
      importeReintegrado: reintegradoNum,
      nota,
      fechaReintegro: reintegraAlgo ? fechaReintegro : null,
    };
    const resultado = gasto
      ? await actualizarGasto(gasto.id, payload)
      : await crearGasto(siniestroId, payload);
    setBusy(false);

    if (!resultado.ok) {
      setGeneral(resultado.message ?? "No se pudo guardar. Revisá los datos.");
      return;
    }
    toast.success(gasto ? "Gasto actualizado." : "Gasto agregado.");
    if (!gasto && resultado.id) onCreated?.(resultado.id);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{gasto ? "Modificar gasto" : "Nuevo gasto"}</DialogTitle>
          <DialogDescription>
            Podés registrar un reintegro parcial: el saldo se calcula solo.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {general ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {general}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Fecha" htmlFor="gas-fecha" required error={errors.fecha}>
              <Input
                id="gas-fecha"
                type="date"
                value={fecha}
                onChange={(event) => setFecha(event.target.value)}
              />
            </FormField>
            <FormField label="Descripción" htmlFor="gas-descripcion" required error={errors.descripcion}>
              <Input
                id="gas-descripcion"
                value={descripcion}
                onChange={(event) => setDescripcion(event.target.value)}
                placeholder="Coseguro Dr Perino Santiago"
                autoFocus
              />
            </FormField>
            <FormField label="Importe" htmlFor="gas-importe" required error={errors.importe}>
              <Input
                id="gas-importe"
                value={importe}
                onChange={(event) => setImporte(event.target.value)}
                placeholder="40.000,00"
                inputMode="decimal"
              />
            </FormField>
            <FormField
              label="Importe reintegrado"
              htmlFor="gas-reintegrado"
              error={errors.reintegrado}
              hint={reintegradoNum > 0 ? `Saldo del gasto: ${formatCurrency(saldo)}` : "Dejalo vacío si todavía no se reintegró."}
            >
              <Input
                id="gas-reintegrado"
                value={reintegrado}
                onChange={(event) => setReintegrado(event.target.value)}
                placeholder="0,00"
                inputMode="decimal"
              />
            </FormField>
            <FormField label="Fecha de reintegro" htmlFor="gas-fecha-reintegro" error={errors.fechaReintegro}>
              <Input
                id="gas-fecha-reintegro"
                type="date"
                value={fechaReintegro}
                onChange={(event) => setFechaReintegro(event.target.value)}
                disabled={!reintegraAlgo}
                className="disabled:opacity-60"
              />
            </FormField>
            <FormField label="Nota interna" htmlFor="gas-nota" className="sm:col-span-2">
              <Input
                id="gas-nota"
                value={nota}
                onChange={(event) => setNota(event.target.value)}
                placeholder="Consulta médica"
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {gasto ? "Guardar cambios" : "Agregar gasto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
