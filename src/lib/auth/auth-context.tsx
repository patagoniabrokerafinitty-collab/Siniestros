import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AuthContext, type AuthContextValue, type AuthResult } from "./context";

function traducirError(message: string): string {
  const texto = message.toLowerCase();
  if (texto.includes("invalid login credentials")) return "Correo o contraseña incorrectos.";
  if (texto.includes("email not confirmed")) return "Confirmá tu correo antes de ingresar.";
  if (texto.includes("user already registered")) return "Ya existe una cuenta con ese correo.";
  if (texto.includes("password should be at least") || texto.includes("password is too short")) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  if (texto.includes("unable to validate email") || texto.includes("invalid email")) {
    return "El correo no tiene un formato válido.";
  }
  if (texto.includes("too many requests") || texto.includes("rate limit")) {
    return "Demasiados intentos. Esperá un momento y volvé a intentar.";
  }
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    // El listener se registra antes de leer la sesión para no perder el evento inicial.
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setSession(sesion);
      setUser(sesion?.user ?? null);
      setCargando(false);
    });

    void supabase.auth.getSession().then(({ data: actual }) => {
      setSession(actual.session);
      setUser(actual.session?.user ?? null);
      setCargando(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      cargando,
      async iniciarSesion(email, password) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) return { ok: false, message: traducirError(error.message) };
        return { ok: true };
      },
      async crearCuenta(email, password) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) return { ok: false, message: traducirError(error.message) };
        if (!data.session) return { ok: true, requiereConfirmacion: true };
        return { ok: true };
      },
      async cerrarSesion() {
        await supabase.auth.signOut();
      },
    }),
    [user, session, cargando],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
