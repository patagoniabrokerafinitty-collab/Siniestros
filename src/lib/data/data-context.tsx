import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth/context";
import { isValidIsoDate, todayIso } from "@/lib/format";
import type {
  Accidentado,
  AccidentadoInput,
  Adjunto,
  Gasto,
  GastoInput,
  Poliza,
  PolizaInput,
  Resultado,
  Siniestro,
  SiniestroInput,
} from "@/lib/types";
import { DataContext, type DataContextValue, type DbState, type DniFiles } from "./context";
import { mapAccidentado, mapGasto, mapPoliza, mapSiniestro } from "./mappers";

const BUCKET_DNI = "dni-adjuntos";
const TIPOS_ADMITIDOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_ARCHIVO = 10 * 1024 * 1024;

const vacio: DbState = { polizas: [], accidentados: [], siniestros: [], gastos: [] };

const fallo = (message: string): Resultado => ({ ok: false, message });
const listo: Resultado = { ok: true };

function traducirError(error: { message?: string; code?: string } | null): string {
  const mensaje = error?.message ?? "";
  if (mensaje.includes("polizas_owner_numero_idx")) return "Ya existe una póliza con ese número.";
  if (mensaje.includes("accidentados_poliza_dni_idx")) return "Ese DNI ya está cargado en esta póliza.";
  if (mensaje.includes("siniestros_accidentado_numero_idx")) {
    return "Ese número de siniestro ya existe para este accidentado.";
  }
  if (mensaje.includes("gastos_importes_check")) {
    return "Revisá los importes: el reintegrado no puede superar el importe.";
  }
  if (mensaje.includes("gastos_reintegro_check")) {
    return "Cargá la fecha de reintegro cuando hay un importe reintegrado.";
  }
  if (error?.code === "42501" || mensaje.includes("row-level security")) {
    return "Tu sesión no tiene permiso para esa operación.";
  }
  return mensaje || "No se pudo completar la operación.";
}

function validarPoliza(input: PolizaInput, polizas: Poliza[], idExcluir?: string): string | null {
  if (!input.numero.trim()) return "El número de póliza es obligatorio.";
  const repetida = polizas.some(
    (p) => p.id !== idExcluir && p.numero.trim().toLowerCase() === input.numero.trim().toLowerCase(),
  );
  if (repetida) return "Ya existe una póliza con ese número (incluidas las dadas de baja).";
  if (input.franquicia < 0) return "La franquicia no puede ser negativa.";
  if (input.limite < 0) return "El límite no puede ser negativo.";
  return null;
}

function validarAccidentado(
  input: AccidentadoInput,
  accidentados: Accidentado[],
  polizaId: string,
  idExcluir?: string,
): string | null {
  if (!input.nombre.trim()) return "El nombre es obligatorio.";
  if (!input.apellido.trim()) return "El apellido es obligatorio.";
  if (!input.dni.trim()) return "El DNI es obligatorio.";
  if (input.nacimiento && !isValidIsoDate(input.nacimiento)) return "La fecha de nacimiento no es válida.";
  const dniNormalizado = input.dni.replace(/\D/g, "");
  if (dniNormalizado.length < 6) return "El DNI debe tener al menos 6 dígitos.";
  const repetido = accidentados.some(
    (a) => a.id !== idExcluir && a.polizaId === polizaId && a.dni.replace(/\D/g, "") === dniNormalizado,
  );
  if (repetido) return "Ese DNI ya está cargado en esta póliza.";
  return null;
}

function validarSiniestro(
  input: SiniestroInput,
  siniestros: Siniestro[],
  accidentadoId: string,
  idExcluir?: string,
): string | null {
  if (!input.numero.trim()) return "El número de siniestro es obligatorio.";
  if (!input.fecha) return "La fecha del siniestro es obligatoria.";
  if (!isValidIsoDate(input.fecha)) return "La fecha del siniestro no es válida.";
  if (input.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.hora)) {
    return "La hora debe tener formato HH:MM.";
  }
  const repetido = siniestros.some(
    (s) =>
      s.id !== idExcluir &&
      s.accidentadoId === accidentadoId &&
      s.numero.trim().toLowerCase() === input.numero.trim().toLowerCase(),
  );
  if (repetido) return "Ese número de siniestro ya existe para este accidentado.";
  return null;
}

function validarGasto(input: GastoInput): string | null {
  if (!input.fecha) return "La fecha del gasto es obligatoria.";
  if (!isValidIsoDate(input.fecha)) return "La fecha del gasto no es válida.";
  if (!input.descripcion.trim()) return "La descripción es obligatoria.";
  if (!Number.isFinite(input.importe) || input.importe < 0) {
    return "El importe debe ser un número mayor o igual a cero.";
  }
  if (!Number.isFinite(input.importeReintegrado) || input.importeReintegrado < 0) {
    return "El importe reintegrado debe ser un número mayor o igual a cero.";
  }
  if (input.importeReintegrado > input.importe) {
    return "El importe reintegrado no puede superar el importe del gasto.";
  }
  if (input.importeReintegrado > 0) {
    if (!input.fechaReintegro) return "Indicá la fecha de reintegro.";
    if (!isValidIsoDate(input.fechaReintegro)) return "La fecha de reintegro no es válida.";
  }
  return null;
}

function validarArchivo(file: File): string | null {
  if (!TIPOS_ADMITIDOS.includes(file.type)) return "El archivo debe ser JPG, PNG, WEBP o GIF.";
  if (file.size > MAX_ARCHIVO) return "El archivo supera los 10 MB.";
  return null;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [db, setDb] = useState<DbState>(vacio);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const dbRef = useRef(db);
  dbRef.current = db;

  const cargarDatos = useCallback(async () => {
    if (!user) {
      setDb(vacio);
      return;
    }
    const [polizasRes, accidentadosRes, siniestrosRes, gastosRes] = await Promise.all([
      supabase.from("polizas").select("*").order("numero", { ascending: true }),
      supabase.from("accidentados").select("*"),
      supabase.from("siniestros").select("*"),
      supabase.from("gastos").select("*"),
    ]);
    const falla = [polizasRes, accidentadosRes, siniestrosRes, gastosRes].find((res) => res.error);
    if (falla?.error) {
      setError(`No se pudieron cargar los datos. ${falla.error.message}`);
      return;
    }
    setError(null);
    setDb({
      polizas: (polizasRes.data ?? []).map(mapPoliza),
      accidentados: (accidentadosRes.data ?? []).map(mapAccidentado),
      siniestros: (siniestrosRes.data ?? []).map(mapSiniestro),
      gastos: (gastosRes.data ?? []).map(mapGasto),
    });
  }, [user]);

  const recargar = useCallback(async () => {
    setCargando(true);
    await cargarDatos();
    setCargando(false);
  }, [cargarDatos]);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  const subirArchivo = useCallback(
    async (file: File): Promise<{ path: string; name: string }> => {
      if (!user) throw new Error("Sesión no iniciada.");
      const extension = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${user.id}/${crypto.randomUUID()}.${extension || "jpg"}`;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET_DNI)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      return { path, name: file.name };
    },
    [user],
  );

  const prepararArchivos = useCallback(
    async (files: DniFiles | undefined) => {
      const resultado: { frente: Adjunto | null; dorso: Adjunto | null } = {
        frente: null,
        dorso: null,
      };
      for (const [lado, file] of [
        ["frente", files?.frente],
        ["dorso", files?.dorso],
      ] as const) {
        if (!file) continue;
        const invalido = validarArchivo(file);
        if (invalido) throw new Error(invalido);
        resultado[lado] = await subirArchivo(file);
      }
      return resultado;
    },
    [subirArchivo],
  );

  const crearPoliza = useCallback(
    async (input: PolizaInput): Promise<Resultado> => {
      if (!user) return fallo("Tu sesión venció. Volvé a iniciar sesión.");
      const errorValidacion = validarPoliza(input, dbRef.current.polizas);
      if (errorValidacion) return fallo(errorValidacion);
      const { data, error: insertError } = await supabase
        .from("polizas")
        .insert({
          owner_id: user.id,
          numero: input.numero.trim(),
          ramo: input.ramo.trim(),
          compania: input.compania.trim(),
          tomador: input.tomador.trim(),
          franquicia: input.franquicia,
          limite: input.limite,
        })
        .select("id")
        .single();
      if (insertError) return fallo(traducirError(insertError));
      await cargarDatos();
      return { ok: true, id: data.id };
    },
    [user, cargarDatos],
  );

  const actualizarPoliza = useCallback(
    async (id: string, input: PolizaInput): Promise<Resultado> => {
      const errorValidacion = validarPoliza(input, dbRef.current.polizas, id);
      if (errorValidacion) return fallo(errorValidacion);
      const { error: updateError } = await supabase
        .from("polizas")
        .update({
          numero: input.numero.trim(),
          ramo: input.ramo.trim(),
          compania: input.compania.trim(),
          tomador: input.tomador.trim(),
          franquicia: input.franquicia,
          limite: input.limite,
        })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const darDeBajaPoliza = useCallback(
    async (id: string): Promise<Resultado> => {
      const { error: rpcError } = await supabase.rpc("dar_de_baja_poliza", {
        p_id: id,
        p_fecha: todayIso(),
      });
      if (rpcError) return fallo(traducirError(rpcError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const restaurarPoliza = useCallback(
    async (id: string): Promise<Resultado> => {
      const { error: updateError } = await supabase
        .from("polizas")
        .update({ estado: "activo", fecha_baja: null })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const crearAccidentado = useCallback(
    async (polizaId: string, input: AccidentadoInput, files?: DniFiles): Promise<Resultado> => {
      if (!user) return fallo("Tu sesión venció. Volvé a iniciar sesión.");
      const errorValidacion = validarAccidentado(input, dbRef.current.accidentados, polizaId);
      if (errorValidacion) return fallo(errorValidacion);
      let adjuntos: { frente: Adjunto | null; dorso: Adjunto | null };
      try {
        adjuntos = await prepararArchivos(files);
      } catch (archivoError) {
        return fallo(
          archivoError instanceof Error ? archivoError.message : "No se pudo subir la imagen del DNI.",
        );
      }
      const { data, error: insertError } = await supabase
        .from("accidentados")
        .insert({
          owner_id: user.id,
          poliza_id: polizaId,
          nombre: input.nombre.trim(),
          apellido: input.apellido.trim(),
          dni: input.dni.trim(),
          nacimiento: input.nacimiento || null,
          dni_frente_path: adjuntos.frente?.path ?? null,
          dni_frente_nombre: adjuntos.frente?.name ?? null,
          dni_dorso_path: adjuntos.dorso?.path ?? null,
          dni_dorso_nombre: adjuntos.dorso?.name ?? null,
        })
        .select("id")
        .single();
      if (insertError) return fallo(traducirError(insertError));
      await cargarDatos();
      return { ok: true, id: data.id };
    },
    [user, prepararArchivos, cargarDatos],
  );

  const actualizarAccidentado = useCallback(
    async (id: string, input: AccidentadoInput, files?: DniFiles): Promise<Resultado> => {
      if (!user) return fallo("Tu sesión venció. Volvé a iniciar sesión.");
      const actual = dbRef.current.accidentados.find((a) => a.id === id);
      if (!actual) return fallo("No se encontró el accidentado.");
      const errorValidacion = validarAccidentado(
        input,
        dbRef.current.accidentados,
        actual.polizaId,
        id,
      );
      if (errorValidacion) return fallo(errorValidacion);

      let frente = actual.dniFrente;
      let dorso = actual.dniDorso;
      try {
        if (files?.frente) {
          const invalido = validarArchivo(files.frente);
          if (invalido) return fallo(invalido);
          frente = await subirArchivo(files.frente);
        }
        if (files?.dorso) {
          const invalido = validarArchivo(files.dorso);
          if (invalido) return fallo(invalido);
          dorso = await subirArchivo(files.dorso);
        }
      } catch (archivoError) {
        return fallo(
          archivoError instanceof Error ? archivoError.message : "No se pudo subir la imagen del DNI.",
        );
      }

      const { error: updateError } = await supabase
        .from("accidentados")
        .update({
          nombre: input.nombre.trim(),
          apellido: input.apellido.trim(),
          dni: input.dni.trim(),
          nacimiento: input.nacimiento || null,
          dni_frente_path: frente?.path ?? null,
          dni_frente_nombre: frente?.name ?? null,
          dni_dorso_path: dorso?.path ?? null,
          dni_dorso_nombre: dorso?.name ?? null,
        })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [user, subirArchivo, cargarDatos],
  );

  const darDeBajaAccidentado = useCallback(
    async (id: string): Promise<Resultado> => {
      const { error: rpcError } = await supabase.rpc("dar_de_baja_accidentado", {
        p_id: id,
        p_fecha: todayIso(),
      });
      if (rpcError) return fallo(traducirError(rpcError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const restaurarAccidentado = useCallback(
    async (id: string): Promise<Resultado> => {
      const actual = dbRef.current.accidentados.find((a) => a.id === id);
      if (!actual) return fallo("No se encontró el accidentado.");
      const poliza = dbRef.current.polizas.find((p) => p.id === actual.polizaId);
      if (poliza?.estado === "baja") return fallo("Restaurá primero la póliza a la que pertenece.");
      const { error: updateError } = await supabase
        .from("accidentados")
        .update({ estado: "activo", fecha_baja: null })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const crearSiniestro = useCallback(
    async (accidentadoId: string, input: SiniestroInput): Promise<Resultado> => {
      if (!user) return fallo("Tu sesión venció. Volvé a iniciar sesión.");
      const errorValidacion = validarSiniestro(input, dbRef.current.siniestros, accidentadoId);
      if (errorValidacion) return fallo(errorValidacion);
      const { data, error: insertError } = await supabase
        .from("siniestros")
        .insert({
          owner_id: user.id,
          accidentado_id: accidentadoId,
          numero: input.numero.trim(),
          fecha: input.fecha,
          hora: input.hora.trim(),
          lugar: input.lugar.trim(),
          alta_medica: input.altaMedica,
          detalle: input.detalle.trim(),
          fecha_ingreso: todayIso(),
        })
        .select("id")
        .single();
      if (insertError) return fallo(traducirError(insertError));
      await cargarDatos();
      return { ok: true, id: data.id };
    },
    [user, cargarDatos],
  );

  const actualizarSiniestro = useCallback(
    async (id: string, input: SiniestroInput): Promise<Resultado> => {
      const actual = dbRef.current.siniestros.find((s) => s.id === id);
      if (!actual) return fallo("No se encontró el siniestro.");
      const errorValidacion = validarSiniestro(
        input,
        dbRef.current.siniestros,
        actual.accidentadoId,
        id,
      );
      if (errorValidacion) return fallo(errorValidacion);
      const { error: updateError } = await supabase
        .from("siniestros")
        .update({
          numero: input.numero.trim(),
          fecha: input.fecha,
          hora: input.hora.trim(),
          lugar: input.lugar.trim(),
          alta_medica: input.altaMedica,
          detalle: input.detalle.trim(),
        })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const darDeBajaSiniestro = useCallback(
    async (id: string): Promise<Resultado> => {
      const { error: rpcError } = await supabase.rpc("dar_de_baja_siniestro", {
        p_id: id,
        p_fecha: todayIso(),
      });
      if (rpcError) return fallo(traducirError(rpcError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const restaurarSiniestro = useCallback(
    async (id: string): Promise<Resultado> => {
      const actual = dbRef.current.siniestros.find((s) => s.id === id);
      if (!actual) return fallo("No se encontró el siniestro.");
      const accidentado = dbRef.current.accidentados.find((a) => a.id === actual.accidentadoId);
      if (accidentado?.estado === "baja") return fallo("Restaurá primero el accidentado.");
      const { error: updateError } = await supabase
        .from("siniestros")
        .update({ estado: "activo", fecha_baja: null })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const crearGasto = useCallback(
    async (siniestroId: string, input: GastoInput): Promise<Resultado> => {
      if (!user) return fallo("Tu sesión venció. Volvé a iniciar sesión.");
      const errorValidacion = validarGasto(input);
      if (errorValidacion) return fallo(errorValidacion);
      const { data, error: insertError } = await supabase
        .from("gastos")
        .insert({
          owner_id: user.id,
          siniestro_id: siniestroId,
          fecha: input.fecha,
          descripcion: input.descripcion.trim(),
          importe: input.importe,
          importe_reintegrado: input.importeReintegrado,
          nota: input.nota.trim(),
          fecha_reintegro: input.importeReintegrado > 0 ? input.fechaReintegro : null,
        })
        .select("id")
        .single();
      if (insertError) return fallo(traducirError(insertError));
      await cargarDatos();
      return { ok: true, id: data.id };
    },
    [user, cargarDatos],
  );

  const actualizarGasto = useCallback(
    async (id: string, input: GastoInput): Promise<Resultado> => {
      const errorValidacion = validarGasto(input);
      if (errorValidacion) return fallo(errorValidacion);
      const { error: updateError } = await supabase
        .from("gastos")
        .update({
          fecha: input.fecha,
          descripcion: input.descripcion.trim(),
          importe: input.importe,
          importe_reintegrado: input.importeReintegrado,
          nota: input.nota.trim(),
          fecha_reintegro: input.importeReintegrado > 0 ? input.fechaReintegro : null,
        })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const darDeBajaGasto = useCallback(
    async (id: string): Promise<Resultado> => {
      const { error: updateError } = await supabase
        .from("gastos")
        .update({ estado: "baja", fecha_baja: todayIso() })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const restaurarGasto = useCallback(
    async (id: string): Promise<Resultado> => {
      const actual = dbRef.current.gastos.find((g) => g.id === id);
      if (!actual) return fallo("No se encontró el gasto.");
      const siniestro = dbRef.current.siniestros.find((s) => s.id === actual.siniestroId);
      if (siniestro?.estado === "baja") return fallo("Restaurá primero el siniestro.");
      const { error: updateError } = await supabase
        .from("gastos")
        .update({ estado: "activo", fecha_baja: null })
        .eq("id", id);
      if (updateError) return fallo(traducirError(updateError));
      await cargarDatos();
      return listo;
    },
    [cargarDatos],
  );

  const descargarAdjunto = useCallback(async (adjunto: Adjunto): Promise<Resultado> => {
    const { data, error: urlError } = await supabase.storage
      .from(BUCKET_DNI)
      .createSignedUrl(adjunto.path, 300, { download: adjunto.name });
    if (urlError || !data?.signedUrl) return fallo("No se pudo abrir el archivo.");
    const enlace = document.createElement("a");
    enlace.href = data.signedUrl;
    enlace.rel = "noreferrer";
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    return listo;
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      ...db,
      cargando,
      error,
      recargar,
      descargarAdjunto,
      crearPoliza,
      actualizarPoliza,
      darDeBajaPoliza,
      restaurarPoliza,
      crearAccidentado,
      actualizarAccidentado,
      darDeBajaAccidentado,
      restaurarAccidentado,
      crearSiniestro,
      actualizarSiniestro,
      darDeBajaSiniestro,
      restaurarSiniestro,
      crearGasto,
      actualizarGasto,
      darDeBajaGasto,
      restaurarGasto,
    }),
    [
      db,
      cargando,
      error,
      recargar,
      descargarAdjunto,
      crearPoliza,
      actualizarPoliza,
      darDeBajaPoliza,
      restaurarPoliza,
      crearAccidentado,
      actualizarAccidentado,
      darDeBajaAccidentado,
      restaurarAccidentado,
      crearSiniestro,
      actualizarSiniestro,
      darDeBajaSiniestro,
      restaurarSiniestro,
      crearGasto,
      actualizarGasto,
      darDeBajaGasto,
      restaurarGasto,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
