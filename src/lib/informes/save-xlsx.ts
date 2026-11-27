const MIME_XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

interface FileSystemWritable {
  write: (data: Blob) => Promise<void>;
  close: () => Promise<void>;
}

interface FileSystemHandle {
  createWritable: () => Promise<FileSystemWritable>;
}

type SavePicker = (options: {
  suggestedName?: string;
  types?: { description: string; accept: Record<string, string[]> }[];
}) => Promise<FileSystemHandle>;

export type SaveStatus = "saved" | "downloaded" | "cancelled";

/**
 * Abre el diálogo del sistema para elegir carpeta y nombre cuando el navegador
 * lo permite; si no, descarga el archivo con el nombre indicado.
 */
export async function guardarXlsx(
  buffer: ArrayBuffer,
  fileName: string,
): Promise<SaveStatus> {
  const blob = new Blob([buffer], { type: MIME_XLSX });
  const picker = (window as unknown as { showSaveFilePicker?: SavePicker })
    .showSaveFilePicker;

  if (picker) {
    try {
      const handle = await picker({
        suggestedName: fileName,
        types: [{ description: "Planilla de Excel", accept: { [MIME_XLSX]: [".xlsx"] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return "saved";
    } catch (error) {
      if ((error as DOMException)?.name === "AbortError") return "cancelled";
      // Sin permiso o navegador sin soporte completo: se descarga igual.
    }
  }

  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = fileName;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "downloaded";
}
