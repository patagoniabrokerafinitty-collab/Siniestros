const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formato moneda usado en la app y en los informes: $ 40.000,00 */
export function formatCurrency(value: number): string {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0).replace(/\u00a0/g, " ");
}

/** Importe sin símbolo, para precargar campos editables. */
export function formatNumberInput(value: number): string {
  if (!Number.isFinite(value)) return "";
  return numberFormatter.format(value);
}

/** Acepta 40.000,50 / 40000.50 / 40,000.50 / $ 40.000 */
export function parseAmount(raw: string): number | null {
  const limpio = raw.replace(/[^\d.,-]/g, "").trim();
  if (!limpio || limpio === "-") return null;

  let normalizado = limpio;
  const tieneComa = normalizado.includes(",");
  const tienePunto = normalizado.includes(".");

  if (tieneComa && tienePunto) {
    // El último separador es el decimal.
    normalizado =
      normalizado.lastIndexOf(",") > normalizado.lastIndexOf(".")
        ? normalizado.replace(/\./g, "").replace(",", ".")
        : normalizado.replace(/,/g, "");
  } else if (tieneComa) {
    const partes = normalizado.split(",");
    normalizado = partes.length > 2 || partes[1].length === 3
      ? normalizado.replace(/,/g, "")
      : normalizado.replace(",", ".");
  } else if (tienePunto) {
    const partes = normalizado.split(".");
    if (partes.length > 2) normalizado = normalizado.replace(/\./g, "");
    else if (partes[1].length === 3) normalizado = normalizado.replace(".", "");
  }

  const numero = Number(normalizado);
  return Number.isFinite(numero) ? numero : null;
}

/** ISO (aaaa-mm-dd) a dd/mm/aaaa sin cruzar zonas horarias. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const [, anio, mes, dia] = match;
  return `${dia}/${mes}/${anio}`;
}

/** dd/mm/aaaa a ISO; devuelve null si la fecha no es válida. */
export function displayToIso(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, dia, mes, anio] = match;
  return isValidIsoDate(`${anio}-${mes}-${dia}`) ? `${anio}-${mes}-${dia}` : null;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [anio, mes, dia] = value.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

export function todayIso(): string {
  const hoy = new Date();
  const mes = `${hoy.getMonth() + 1}`.padStart(2, "0");
  const dia = `${hoy.getDate()}`.padStart(2, "0");
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

export function fullName(persona: { nombre: string; apellido: string }): string {
  return `${persona.nombre} ${persona.apellido}`.trim();
}

/** Limpia caracteres no permitidos en nombres de archivo. */
export function safeFileName(value: string): string {
  return value
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
