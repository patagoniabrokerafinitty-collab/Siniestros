import { createContext, useContext } from "react";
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

export type DniFiles = {
  frente?: File | null;
  dorso?: File | null;
};

export interface DbState {
  polizas: Poliza[];
  accidentados: Accidentado[];
  siniestros: Siniestro[];
  gastos: Gasto[];
}

export interface DataContextValue extends DbState {
  cargando: boolean;
  error: string | null;
  recargar: () => Promise<void>;
  descargarAdjunto: (adjunto: Adjunto) => Promise<Resultado>;
  crearPoliza: (input: PolizaInput) => Promise<Resultado>;
  actualizarPoliza: (id: string, input: PolizaInput) => Promise<Resultado>;
  darDeBajaPoliza: (id: string) => Promise<Resultado>;
  restaurarPoliza: (id: string) => Promise<Resultado>;
  crearAccidentado: (polizaId: string, input: AccidentadoInput, files?: DniFiles) => Promise<Resultado>;
  actualizarAccidentado: (id: string, input: AccidentadoInput, files?: DniFiles) => Promise<Resultado>;
  darDeBajaAccidentado: (id: string) => Promise<Resultado>;
  restaurarAccidentado: (id: string) => Promise<Resultado>;
  crearSiniestro: (accidentadoId: string, input: SiniestroInput) => Promise<Resultado>;
  actualizarSiniestro: (id: string, input: SiniestroInput) => Promise<Resultado>;
  darDeBajaSiniestro: (id: string) => Promise<Resultado>;
  restaurarSiniestro: (id: string) => Promise<Resultado>;
  crearGasto: (siniestroId: string, input: GastoInput) => Promise<Resultado>;
  actualizarGasto: (id: string, input: GastoInput) => Promise<Resultado>;
  darDeBajaGasto: (id: string) => Promise<Resultado>;
  restaurarGasto: (id: string) => Promise<Resultado>;
}

export const DataContext = createContext<DataContextValue | null>(null);

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData debe usarse dentro de DataProvider.");
  return context;
}
