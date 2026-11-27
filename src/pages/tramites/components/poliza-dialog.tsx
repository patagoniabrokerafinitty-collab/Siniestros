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
import { FormField } from "@/components/common/form-field";
import { formatNumberInput, parseAmount } from "@/lib/format";
import { useData } from "@/lib/data/context";
import type { Poliza } from "@/lib/types";

interface PolizaDialogProps {
  poliza?: Poliza;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

export function PolizaDialog({ poliza, onClose, onCreated }: PolizaDialogProps) {
  const { crearPoliza, actualizarPoliza } = useData();
  const [numero, setNumero] = useState(poliza?.numero ?? "");
  const [ramo, setRamo] = useState(poliza?.ramo ?? "");
  const [compania, setCompania] = useState(poliza?.compania ?? "");
  const [tomador, setTomador] = useState(poliza?.tomador ?? "");
  const [franquicia, setFranquicia] = useState(
    poliza ? formatNumberInput(poliza.franquicia) : "",
  );
  const [limite, setLimite] = useState(poliza ? formatNumberInput(poliza.limite) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const siguientes: Record<string, string> = {};
    const franquiciaNum = franquicia.trim() ? parseAmount(franquicia) : 0;
    const limiteNum = limite.trim() ? parseAmount(limite) : 0;

    if (!numero.trim()) siguientes.numero = "Ingresá el número de póliza.";
    if (franquiciaNum === null || franquiciaNum < 0)
      siguientes.franquicia = "Ingresá un importe válido.";
    if (limiteNum === null || limiteNum < 0) siguientes.limite = "Ingresá un importe válido.";

    setErrors(siguientes);
    if (Object.keys(siguientes).length > 0) return;

    setBusy(true);
    setGeneral("");
    const payload = {
      numero,
      ramo,
      compania,
      tomador,
      franquicia: franquiciaNum ?? 0,
      limite: limiteNum ?? 0,
    };
    const resultado = poliza
      ? await actualizarPoliza(poliza.id, payload)
      : await crearPoliza(payload);
    setBusy(false);

    if (!resultado.ok) {
      setGeneral(resultado.message ?? "No se pudo guardar. Revisá los datos.");
      return;
    }
    toast.success(poliza ? "Póliza actualizada." : "Póliza creada.");
    if (!poliza && resultado.id) onCreated?.(resultado.id);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{poliza ? "Modificar póliza" : "Nueva póliza"}</DialogTitle>
          <DialogDescription>
            Los datos de la póliza definen la franquicia y el límite que se usan en los informes.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {general ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {general}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Número de póliza" htmlFor="pol-numero" required error={errors.numero}>
              <Input
                id="pol-numero"
                value={numero}
                onChange={(event) => setNumero(event.target.value)}
                placeholder="64497691"
                inputMode="numeric"
                autoFocus
              />
            </FormField>
            <FormField label="Ramo" htmlFor="pol-ramo">
              <Input
                id="pol-ramo"
                value={ramo}
                onChange={(event) => setRamo(event.target.value)}
                placeholder="Accidentes personales"
              />
            </FormField>
            <FormField label="Compañía" htmlFor="pol-compania">
              <Input
                id="pol-compania"
                value={compania}
                onChange={(event) => setCompania(event.target.value)}
                placeholder="Sancor Seguros"
              />
            </FormField>
            <FormField label="Tomador" htmlFor="pol-tomador">
              <Input
                id="pol-tomador"
                value={tomador}
                onChange={(event) => setTomador(event.target.value)}
                placeholder="Club Huracan"
              />
            </FormField>
            <FormField
              label="Franquicia"
              htmlFor="pol-franquicia"
              error={errors.franquicia}
              hint="Se descuenta del total a reintegrar."
            >
              <Input
                id="pol-franquicia"
                value={franquicia}
                onChange={(event) => setFranquicia(event.target.value)}
                placeholder="0,00"
                inputMode="decimal"
              />
            </FormField>
            <FormField label="Límite / tope" htmlFor="pol-limite" error={errors.limite}>
              <Input
                id="pol-limite"
                value={limite}
                onChange={(event) => setLimite(event.target.value)}
                placeholder="0,00"
                inputMode="decimal"
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {poliza ? "Guardar cambios" : "Crear póliza"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
