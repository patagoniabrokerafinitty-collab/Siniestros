import type { Accidentado, Gasto, Poliza, Siniestro } from "@/lib/types";

export interface TotalesSiniestro {
  total: number;
  reintegrado: number;
  saldo: number;
}

export function gastosActivos(gastos: Gasto[]): Gasto[] {
  return gastos.filter((gasto) => gasto.estado === "activo");
}

export function gastosParaInforme(gastos: Gasto[]): Gasto[] {
  return [...gastosActivos(gastos)].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Total a reintegrar − franquicia − total reintegrado en cuenta. */
export function calcularTotales(gastos: Gasto[], franquicia: number): TotalesSiniestro {
  const activos = gastosActivos(gastos);
  const total = activos.reduce((suma, gasto) => suma + gasto.importe, 0);
  const reintegrado = activos.reduce((suma, gasto) => suma + gasto.importeReintegrado, 0);
  return { total, reintegrado, saldo: total - franquicia - reintegrado };
}

export interface FilaPeriodo {
  siniestroId: string;
  polizaNumero: string;
  tomador: string;
  siniestroNumero: string;
  siniestrado: string;
  fecha: string;
  estado: "activo" | "baja";
  total: number;
  reintegrado: number;
  franquicia: number;
  saldo: number;
  limite: number;
}

interface FuentePeriodo {
  polizas: Poliza[];
  accidentados: Accidentado[];
  siniestros: Siniestro[];
  gastos: Gasto[];
}

/** Una fila por siniestro cuya fecha del hecho cae dentro del período. */
export function construirFilasPeriodo(
  fuente: FuentePeriodo,
  desde: string,
  hasta: string,
): FilaPeriodo[] {
  return fuente.siniestros
    .filter((siniestro) => siniestro.fecha >= desde && siniestro.fecha <= hasta)
    .map((siniestro) => {
      const accidentado = fuente.accidentados.find((a) => a.id === siniestro.accidentadoId);
      const poliza = fuente.polizas.find((p) => p.id === accidentado?.polizaId);
      const gastos = fuente.gastos.filter((g) => g.siniestroId === siniestro.id);
      const totales = calcularTotales(gastos, poliza?.franquicia ?? 0);
      return {
        siniestroId: siniestro.id,
        polizaNumero: poliza?.numero ?? "-",
        tomador: poliza?.tomador ?? "-",
        siniestroNumero: siniestro.numero,
        siniestrado: accidentado ? `${accidentado.nombre} ${accidentado.apellido}`.trim() : "Sin accidentado",
        fecha: siniestro.fecha,
        estado: siniestro.estado,
        total: totales.total,
        reintegrado: totales.reintegrado,
        franquicia: poliza?.franquicia ?? 0,
        saldo: totales.saldo,
        limite: poliza?.limite ?? 0,
      };
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}
