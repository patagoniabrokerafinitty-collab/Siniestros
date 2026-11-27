import ExcelJS from "exceljs";
import type { Accidentado, Gasto, Poliza, Siniestro } from "@/lib/types";
import { calcularTotales, gastosParaInforme, type FilaPeriodo } from "./calculos";

const MONEDA = '"$" #,##0.00';
const FORMATO_FECHA = "dd/mm/yyyy";
const FONDO_ENCABEZADO = "FFF1EFEA";
const COLOR_BORDE = "FFD9D5CD";

const borde = () => ({
  top: { style: "thin" as const, color: { argb: COLOR_BORDE } },
  left: { style: "thin" as const, color: { argb: COLOR_BORDE } },
  bottom: { style: "thin" as const, color: { argb: COLOR_BORDE } },
  right: { style: "thin" as const, color: { argb: COLOR_BORDE } },
});

function fechaCelda(iso: string): Date {
  const [anio, mes, dia] = iso.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
}

function pintarEncabezado(celda: ExcelJS.Cell) {
  celda.font = { bold: true, color: { argb: "FF1F2933" } };
  celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: FONDO_ENCABEZADO } };
  celda.border = borde();
  celda.alignment = { vertical: "middle", wrapText: true };
}

export interface DatosInformeSiniestro {
  poliza: Poliza | null;
  accidentado: Accidentado;
  siniestro: Siniestro;
  gastos: Gasto[];
}

/** Primera planilla: detalle de gastos y totales de un siniestro. */
export async function construirInformeSiniestro(
  datos: DatosInformeSiniestro,
): Promise<ArrayBuffer> {
  const { poliza, accidentado, siniestro, gastos } = datos;
  const libro = new ExcelJS.Workbook();
  libro.creator = "Trámites Seguros";
  const hoja = libro.addWorksheet("Informe", { views: [{ showGridLines: false }] });

  hoja.columns = [
    { width: 13 },
    { width: 42 },
    { width: 16 },
    { width: 30 },
    { width: 18 },
    { width: 18 },
  ];

  hoja.mergeCells("A1:C1");
  hoja.getCell("A1").value = `${accidentado.nombre} ${accidentado.apellido}`.trim();
  hoja.getCell("A1").font = { bold: true, size: 12 };

  hoja.getCell("E1").value = "Franquicia";
  hoja.getCell("E1").font = { bold: true };
  hoja.getCell("F1").value = poliza?.franquicia ?? 0;
  hoja.getCell("F1").numFmt = MONEDA;

  hoja.getCell("A2").value = "Siniestro";
  hoja.getCell("A2").font = { bold: true };
  hoja.getCell("B2").value = siniestro.numero;
  hoja.getCell("B2").numFmt = "@";

  hoja.getCell("E2").value = "Límite";
  hoja.getCell("E2").font = { bold: true };
  hoja.getCell("F2").value = poliza?.limite ?? 0;
  hoja.getCell("F2").numFmt = MONEDA;

  hoja.getCell("A3").value = "Póliza";
  hoja.getCell("A3").font = { bold: true };
  hoja.getCell("B3").value = poliza?.numero ?? "-";
  hoja.getCell("B3").numFmt = "@";

  const encabezados = [
    "Fecha",
    "Descripción",
    "Importe",
    "Nota",
    "Imp. Reintegrado",
    "Fecha de reintegro",
  ];
  encabezados.forEach((texto, indice) => {
    const celda = hoja.getCell(5, indice + 1);
    celda.value = texto;
    pintarEncabezado(celda);
  });
  hoja.getRow(5).height = 20;

  const filas = gastosParaInforme(gastos);
  filas.forEach((gasto, indice) => {
    const fila = hoja.getRow(6 + indice);
    const fecha = fila.getCell(1);
    fecha.value = fechaCelda(gasto.fecha);
    fecha.numFmt = FORMATO_FECHA;

    fila.getCell(2).value = gasto.descripcion;

    const importe = fila.getCell(3);
    importe.value = gasto.importe;
    importe.numFmt = MONEDA;

    fila.getCell(4).value = gasto.nota;

    const reintegrado = fila.getCell(5);
    reintegrado.value = gasto.importeReintegrado > 0 ? gasto.importeReintegrado : null;
    reintegrado.numFmt = MONEDA;

    const fechaReintegro = fila.getCell(6);
    fechaReintegro.value = gasto.fechaReintegro ? fechaCelda(gasto.fechaReintegro) : null;
    fechaReintegro.numFmt = FORMATO_FECHA;

    for (let columna = 1; columna <= 6; columna += 1) {
      fila.getCell(columna).border = borde();
    }
  });

  const { total, reintegrado, saldo } = calcularTotales(gastos, poliza?.franquicia ?? 0);
  const filaTotal = hoja.getRow(6 + filas.length + 1);
  filaTotal.getCell(2).value = "Total a reintegrar";
  filaTotal.getCell(3).value = total;
  filaTotal.getCell(3).numFmt = MONEDA;
  filaTotal.getCell(4).value = "Total reintegrado en cuenta";
  filaTotal.getCell(5).value = reintegrado;
  filaTotal.getCell(5).numFmt = MONEDA;

  const filaSaldo = hoja.getRow(7 + filas.length + 1);
  filaSaldo.getCell(4).value = "Saldo a reintegrar";
  filaSaldo.getCell(5).value = saldo;
  filaSaldo.getCell(5).numFmt = MONEDA;

  [filaTotal, filaSaldo].forEach((fila) => {
    [2, 3, 4, 5].forEach((columna) => {
      const celda = fila.getCell(columna);
      celda.font = { bold: true };
      celda.border = {
        bottom: { style: "thin", color: { argb: COLOR_BORDE } },
      };
    });
  });

  return (await libro.xlsx.writeBuffer()) as ArrayBuffer;
}

/** Segunda planilla: una fila por siniestro dentro del período elegido. */
export async function construirInformePeriodo(filas: FilaPeriodo[]): Promise<ArrayBuffer> {
  const libro = new ExcelJS.Workbook();
  libro.creator = "Trámites Seguros";
  const hoja = libro.addWorksheet("Siniestros", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  hoja.columns = [
    { width: 14 },
    { width: 26 },
    { width: 16 },
    { width: 26 },
    { width: 15 },
    { width: 13 },
    { width: 22 },
    { width: 18 },
    { width: 16 },
    { width: 20 },
    { width: 18 },
  ];

  const encabezados = [
    "Nro Póliza",
    "Tomador",
    "Nro Siniestro",
    "Nombre de siniestrado",
    "Fecha de siniestro",
    "Estado",
    "Total importe a reintegrar",
    "Total reintegrado",
    "Franquicia",
    "Saldo a reintegrar",
    "Límite",
  ];

  encabezados.forEach((texto, indice) => {
    const celda = hoja.getCell(1, indice + 1);
    celda.value = texto;
    pintarEncabezado(celda);
  });
  hoja.getRow(1).height = 34;

  filas.forEach((fila, indice) => {
    const actual = hoja.getRow(2 + indice);
    actual.getCell(1).value = fila.polizaNumero;
    actual.getCell(1).numFmt = "@";
    actual.getCell(2).value = fila.tomador;
    actual.getCell(3).value = fila.siniestroNumero;
    actual.getCell(3).numFmt = "@";
    actual.getCell(4).value = fila.siniestrado;

    const fecha = actual.getCell(5);
    fecha.value = fechaCelda(fila.fecha);
    fecha.numFmt = FORMATO_FECHA;

    actual.getCell(6).value = fila.estado === "activo" ? "Activo" : "Dado de baja";

    const importes: [number, number][] = [
      [7, fila.total],
      [8, fila.reintegrado],
      [9, fila.franquicia],
      [10, fila.saldo],
      [11, fila.limite],
    ];
    importes.forEach(([columna, valor]) => {
      const celda = actual.getCell(columna);
      celda.value = valor;
      celda.numFmt = MONEDA;
    });

    for (let columna = 1; columna <= 11; columna += 1) {
      actual.getCell(columna).border = borde();
    }
  });

  if (filas.length > 0) {
    hoja.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: filas.length + 1, column: 11 },
    };
  }

  return (await libro.xlsx.writeBuffer()) as ArrayBuffer;
}
