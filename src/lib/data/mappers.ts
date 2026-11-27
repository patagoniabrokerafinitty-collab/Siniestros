import type { Database } from "@/integrations/supabase/types";
import type { Accidentado, Gasto, Poliza, Siniestro } from "@/lib/types";

type Tablas = Database["public"]["Tables"];
export type PolizaRow = Tablas["polizas"]["Row"];
export type AccidentadoRow = Tablas["accidentados"]["Row"];
export type SiniestroRow = Tablas["siniestros"]["Row"];
export type GastoRow = Tablas["gastos"]["Row"];

const estadoDe = (valor: string): "activo" | "baja" => (valor === "baja" ? "baja" : "activo");

export function mapPoliza(row: PolizaRow): Poliza {
  return {
    id: row.id,
    numero: row.numero,
    ramo: row.ramo,
    compania: row.compania,
    tomador: row.tomador,
    franquicia: Number(row.franquicia),
    limite: Number(row.limite),
    estado: estadoDe(row.estado),
    fechaBaja: row.fecha_baja,
  };
}

export function mapAccidentado(row: AccidentadoRow): Accidentado {
  return {
    id: row.id,
    polizaId: row.poliza_id,
    nombre: row.nombre,
    apellido: row.apellido,
    dni: row.dni,
    nacimiento: row.nacimiento,
    dniFrente: row.dni_frente_path
      ? { name: row.dni_frente_nombre ?? "DNI frente", path: row.dni_frente_path }
      : null,
    dniDorso: row.dni_dorso_path
      ? { name: row.dni_dorso_nombre ?? "DNI dorso", path: row.dni_dorso_path }
      : null,
    estado: estadoDe(row.estado),
    fechaBaja: row.fecha_baja,
  };
}

export function mapSiniestro(row: SiniestroRow): Siniestro {
  return {
    id: row.id,
    accidentadoId: row.accidentado_id,
    numero: row.numero,
    fecha: row.fecha,
    hora: row.hora,
    lugar: row.lugar,
    altaMedica: row.alta_medica,
    detalle: row.detalle,
    fechaIngreso: row.fecha_ingreso,
    estado: estadoDe(row.estado),
    fechaBaja: row.fecha_baja,
  };
}

export function mapGasto(row: GastoRow): Gasto {
  return {
    id: row.id,
    siniestroId: row.siniestro_id,
    fecha: row.fecha,
    descripcion: row.descripcion,
    importe: Number(row.importe),
    importeReintegrado: Number(row.importe_reintegrado),
    nota: row.nota,
    fechaReintegro: row.fecha_reintegro,
    estado: estadoDe(row.estado),
    fechaBaja: row.fecha_baja,
  };
}
