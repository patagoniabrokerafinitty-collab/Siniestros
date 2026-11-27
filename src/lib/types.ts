export type Estado = "activo" | "baja";

export interface Adjunto {
  name: string;
  path: string;
}

export interface Poliza {
  id: string;
  numero: string;
  ramo: string;
  compania: string;
  tomador: string;
  franquicia: number;
  limite: number;
  estado: Estado;
  fechaBaja: string | null;
}

export interface Accidentado {
  id: string;
  polizaId: string;
  nombre: string;
  apellido: string;
  dni: string;
  nacimiento: string | null;
  dniFrente: Adjunto | null;
  dniDorso: Adjunto | null;
  estado: Estado;
  fechaBaja: string | null;
}

export interface Siniestro {
  id: string;
  accidentadoId: string;
  numero: string;
  fecha: string;
  hora: string;
  lugar: string;
  altaMedica: boolean;
  detalle: string;
  fechaIngreso: string;
  estado: Estado;
  fechaBaja: string | null;
}

export interface Gasto {
  id: string;
  siniestroId: string;
  fecha: string;
  descripcion: string;
  importe: number;
  importeReintegrado: number;
  nota: string;
  fechaReintegro: string | null;
  estado: Estado;
  fechaBaja: string | null;
}

export interface PolizaInput {
  numero: string;
  ramo: string;
  compania: string;
  tomador: string;
  franquicia: number;
  limite: number;
}

export interface AccidentadoInput {
  nombre: string;
  apellido: string;
  dni: string;
  nacimiento: string | null;
}

export interface SiniestroInput {
  numero: string;
  fecha: string;
  hora: string;
  lugar: string;
  altaMedica: boolean;
  detalle: string;
}

export interface GastoInput {
  fecha: string;
  descripcion: string;
  importe: number;
  importeReintegrado: number;
  nota: string;
  fechaReintegro: string | null;
}

export interface Resultado {
  ok: boolean;
  id?: string;
  message?: string;
}
