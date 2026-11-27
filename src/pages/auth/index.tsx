import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  MailCheck,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth/context";

type Modo = "ingresar" | "crear";

const beneficios = [
  "Pólizas, accidentados, siniestros y gastos en un solo flujo.",
  "Las bajas conservan el historial y se pueden restaurar.",
  "Informes en Excel por siniestro y por período.",
];

export default function AuthPage() {
  const { iniciarSesion, crearCuenta } = useAuth();
  const [modo, setModo] = useState<Modo>("ingresar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmacion, setConfirmacion] = useState(false);

  async function enviar(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!email.trim() || !email.includes("@")) {
      setError("Ingresá un correo válido.");
      return;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setBusy(true);
    const resultado =
      modo === "ingresar"
        ? await iniciarSesion(email, password)
        : await crearCuenta(email, password);
    setBusy(false);

    if (!resultado.ok) {
      setError(resultado.message ?? "No se pudo completar la operación.");
      return;
    }
    if (resultado.requiereConfirmacion) {
      setConfirmacion(true);
    }
    setPassword("");
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-[46%] max-w-xl flex-col justify-between bg-brand p-10 text-brand-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-foreground/15">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Trámites Seguros</p>
            <p className="text-xs text-brand-foreground/70">Seguimiento de siniestros</p>
          </div>
        </div>

        <div>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Todo el trámite de un siniestro, sin planillas sueltas.
          </h1>
          <ul className="mt-8 space-y-3">
            {beneficios.map((beneficio) => (
              <li key={beneficio} className="flex items-start gap-2.5 text-sm text-brand-foreground/85">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-foreground/70" />
                <span>{beneficio}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 text-xs text-brand-foreground/60">
          <FileSpreadsheet className="h-4 w-4" />
          Informes listos para Excel, sin transcribir datos.
        </div>
      </aside>

      <main className="flex w-full items-center justify-center px-5 py-10 lg:w-[54%]">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-brand-foreground">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold">Trámites Seguros</span>
          </div>

          {confirmacion ? (
            <div className="rounded-xl border border-border/80 bg-card p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft">
                <MailCheck className="h-5 w-5 text-brand" />
              </div>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">Revisá tu correo</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Te enviamos un enlace a <strong className="text-foreground">{email}</strong> para
                confirmar la cuenta. Después de confirmarla, ya podés ingresar.
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-5 w-full"
                onClick={() => {
                  setConfirmacion(false);
                  setModo("ingresar");
                }}
              >
                Volver al ingreso
              </Button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-semibold tracking-tight">
                {modo === "ingresar" ? "Ingresá a tu cuenta" : "Creá tu cuenta"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {modo === "ingresar"
                  ? "Tus trámites te esperan donde los dejaste."
                  : "Cada cuenta ve únicamente sus propios trámites y documentos."}
              </p>

              <Tabs
                value={modo}
                onValueChange={(valor) => {
                  setModo(valor as Modo);
                  setError("");
                }}
                className="mt-6"
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="ingresar">Ingresar</TabsTrigger>
                  <TabsTrigger value="crear">Crear cuenta</TabsTrigger>
                </TabsList>
              </Tabs>

              <form onSubmit={enviar} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="auth-email">Correo electrónico</Label>
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nombre@estudio.com"
                    className="h-11"
                    autoFocus
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="auth-password">Contraseña</Label>
                  <Input
                    id="auth-password"
                    type="password"
                    autoComplete={modo === "ingresar" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Al menos 6 caracteres"
                    className="h-11"
                  />
                </div>

                {error ? (
                  <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                    {error}
                  </p>
                ) : null}

                <Button type="submit" className="h-11 w-full" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {modo === "ingresar" ? "Ingresar" : "Crear cuenta"}
                  {!busy ? <ArrowRight className="h-4 w-4" /> : null}
                </Button>
              </form>

              <p className="mt-6 text-center text-xs text-muted-foreground">
                Los datos y las imágenes de DNI quedan guardados de forma privada en tu cuenta.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
