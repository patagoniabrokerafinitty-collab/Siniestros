import { createContext, useContext } from "react";
import type { Session, User } from "@supabase/supabase-js";

export interface AuthResult {
  ok: boolean;
  requiereConfirmacion?: boolean;
  message?: string;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  cargando: boolean;
  iniciarSesion: (email: string, password: string) => Promise<AuthResult>;
  crearCuenta: (email: string, password: string) => Promise<AuthResult>;
  cerrarSesion: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return context;
}
