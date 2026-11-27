import { AppShell } from "@/components/layout/app-shell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InformeSiniestro } from "./components/informe-siniestro";
import { InformePeriodo } from "./components/informe-periodo";

export default function InformesPage() {
  return (
    <AppShell>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">Informes</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">
          Informes en Excel
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Exportá el detalle de un siniestro o el resumen de todos los siniestros de un período.
        </p>
      </div>

      <Tabs defaultValue="siniestro" className="mt-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="siniestro">Por siniestro</TabsTrigger>
          <TabsTrigger value="periodo">Por período</TabsTrigger>
        </TabsList>
        <TabsContent value="siniestro" className="mt-4">
          <InformeSiniestro />
        </TabsContent>
        <TabsContent value="periodo" className="mt-4">
          <InformePeriodo />
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
