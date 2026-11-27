import { useState, type FormEvent } from "react";
import { Paperclip } from "lucide-react";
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
import { useData } from "@/lib/data/context";
import type { Accidentado, Adjunto } from "@/lib/types";

interface AccidentadoDialogProps {
  polizaId: string;
  accidentado?: Accidentado;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

export function AccidentadoDialog({
  polizaId,
  accidentado,
  onClose,
  onCreated,
}: AccidentadoDialogProps) {
  const { crearAccidentado, actualizarAccidentado } = useData();
  const [nombre, setNombre] = useState(accidentado?.nombre ?? "");
  const [apellido, setApellido] = useState(accidentado?.apellido ?? "");
  const [dni, setDni] = useState(accidentado?.dni ?? "");
  const [nacimiento, setNacimiento] = useState(accidentado?.nacimiento ?? "");
  const [frente, setFrente] = useState<File | null | undefined>(undefined);
  const [dorso, setDorso] = useState<File | null | undefined>(undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const siguientes: Record<string, string> = {};
    if (!nombre.trim()) siguientes.nombre = "Ingresá el nombre.";
    if (!apellido.trim()) siguientes.apellido = "Ingresá el apellido.";
    if (!dni.trim()) siguientes.dni = "Ingresá el DNI.";
    setErrors(siguientes);
    if (Object.keys(siguientes).length > 0) return;

    setBusy(true);
    setGeneral("");
    const payload = { nombre, apellido, dni, nacimiento: nacimiento || null };
    const files = { frente, dorso };
    const resultado = accidentado
      ? await actualizarAccidentado(accidentado.id, payload, files)
      : await crearAccidentado(polizaId, payload, files);
    setBusy(false);

    if (!resultado.ok) {
      setGeneral(resultado.message ?? "No se pudo guardar. Revisá los datos.");
      return;
    }
    toast.success(accidentado ? "Accidentado actualizado." : "Accidentado agregado a la póliza.");
    if (!accidentado && resultado.id) onCreated?.(resultado.id);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {accidentado ? "Modificar accidentado" : "Nuevo accidentado"}
          </DialogTitle>
          <DialogDescription>
            Cargá los datos personales y, si los tenés, las imágenes del DNI.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {general ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {general}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nombre" htmlFor="acc-nombre" required error={errors.nombre}>
              <Input
                id="acc-nombre"
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
                placeholder="Ciro"
                autoFocus
              />
            </FormField>
            <FormField label="Apellido" htmlFor="acc-apellido" required error={errors.apellido}>
              <Input
                id="acc-apellido"
                value={apellido}
                onChange={(event) => setApellido(event.target.value)}
                placeholder="Sardon Quevedo"
              />
            </FormField>
            <FormField label="DNI" htmlFor="acc-dni" required error={errors.dni}>
              <Input
                id="acc-dni"
                value={dni}
                onChange={(event) => setDni(event.target.value)}
                placeholder="28456123"
                inputMode="numeric"
              />
            </FormField>
            <FormField label="Fecha de nacimiento" htmlFor="acc-nacimiento">
              <Input
                id="acc-nacimiento"
                type="date"
                value={nacimiento}
                onChange={(event) => setNacimiento(event.target.value)}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="DNI frente" htmlFor="acc-frente" hint="JPG, PNG, WEBP o GIF hasta 10 MB.">
              <Input
                id="acc-frente"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => {
                  const archivo = event.target.files?.[0];
                  if (archivo) setFrente(archivo);
                }}
                className="cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-2.5 file:py-1 file:text-xs file:font-medium"
              />
              <AdjuntoActual adjunto={accidentado?.dniFrente} />
            </FormField>
            <FormField label="DNI dorso" htmlFor="acc-dorso" hint="JPG, PNG, WEBP o GIF hasta 10 MB.">
              <Input
                id="acc-dorso"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => {
                  const archivo = event.target.files?.[0];
                  if (archivo) setDorso(archivo);
                }}
                className="cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-2.5 file:py-1 file:text-xs file:font-medium"
              />
              <AdjuntoActual adjunto={accidentado?.dniDorso} />
            </FormField>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {accidentado ? "Guardar cambios" : "Agregar accidentado"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AdjuntoActual({ adjunto }: { adjunto: Adjunto | null }) {
  if (!adjunto) return null;
  return (
    <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Paperclip className="h-3.5 w-3.5" />
      Archivo actual: {adjunto.name}
    </p>
  );
}
