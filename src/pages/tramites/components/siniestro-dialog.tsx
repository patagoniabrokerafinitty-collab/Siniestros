import { useState, type FormEvent } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/common/form-field";
import { todayIso } from "@/lib/format";
import { useData } from "@/lib/data/context";
import type { Siniestro } from "@/lib/types";

interface SiniestroDialogProps {
  accidentadoId: string;
  siniestro?: Siniestro;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

export function SiniestroDialog({
  accidentadoId,
  siniestro,
  onClose,
  onCreated,
}: SiniestroDialogProps) {
  const { crearSiniestro, actualizarSiniestro } = useData();
  const [numero, setNumero] = useState(siniestro?.numero ?? "");
  const [fecha, setFecha] = useState(siniestro?.fecha ?? todayIso());
  const [hora, setHora] = useState(siniestro?.hora ?? "");
  const [lugar, setLugar] = useState(siniestro?.lugar ?? "");
  const [altaMedica, setAltaMedica] = useState(siniestro?.altaMedica ?? false);
  const [detalle, setDetalle] = useState(siniestro?.detalle ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const siguientes: Record<string, string> = {};
    if (!numero.trim()) siguientes.numero = "Ingresá el número de siniestro.";
    if (!fecha) siguientes.fecha = "Ingresá la fecha del siniestro.";
    setErrors(siguientes);
    if (Object.keys(siguientes).length > 0) return;

    setBusy(true);
    setGeneral("");
    const payload = { numero, fecha, hora, lugar, altaMedica, detalle };
    const resultado = siniestro
      ? await actualizarSiniestro(siniestro.id, payload)
      : await crearSiniestro(accidentadoId, payload);
    setBusy(false);

    if (!resultado.ok) {
      setGeneral(resultado.message ?? "No se pudo guardar. Revisá los datos.");
      return;
    }
    toast.success(siniestro ? "Siniestro actualizado." : "Siniestro registrado.");
    if (!siniestro && resultado.id) onCreated?.(resultado.id);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{siniestro ? "Modificar siniestro" : "Nuevo siniestro"}</DialogTitle>
          <DialogDescription>
            La fecha de registro se completa automáticamente con el día de hoy.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {general ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {general}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Número de siniestro" htmlFor="sin-numero" required error={errors.numero}>
              <Input
                id="sin-numero"
                value={numero}
                onChange={(event) => setNumero(event.target.value)}
                placeholder="601033670205"
                inputMode="numeric"
                autoFocus
              />
            </FormField>
            <FormField label="Fecha del siniestro" htmlFor="sin-fecha" required error={errors.fecha}>
              <Input
                id="sin-fecha"
                type="date"
                value={fecha}
                onChange={(event) => setFecha(event.target.value)}
              />
            </FormField>
            <FormField label="Hora" htmlFor="sin-hora" hint="Formato HH:MM (opcional).">
              <Input
                id="sin-hora"
                type="time"
                value={hora}
                onChange={(event) => setHora(event.target.value)}
              />
            </FormField>
            <FormField label="Lugar" htmlFor="sin-lugar">
              <Input
                id="sin-lugar"
                value={lugar}
                onChange={(event) => setLugar(event.target.value)}
                placeholder="Predio del club - cancha 2"
              />
            </FormField>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border/80 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-medium">Alta médica otorgada</p>
              <p className="text-xs text-muted-foreground">
                Los siniestros sin alta médica se listan primero.
              </p>
            </div>
            <Switch checked={altaMedica} onCheckedChange={setAltaMedica} aria-label="Alta médica otorgada" />
          </div>

          <FormField label="Detalles / descripción" htmlFor="sin-detalle">
            <Textarea
              id="sin-detalle"
              value={detalle}
              onChange={(event) => setDetalle(event.target.value)}
              placeholder="Qué pasó, tratamiento indicado, observaciones..."
              rows={4}
            />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {siniestro ? "Guardar cambios" : "Registrar siniestro"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
