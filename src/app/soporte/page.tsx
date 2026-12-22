import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/modules/shared/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Soporte y Contacto — ProTrack",
  description:
    "Centro de soporte, contacto y preguntas frecuentes para usuarios de ProTrack y la app móvil ProTrack Conductor.",
};

export default function SupportPage() {
  return (
    <LegalPageShell
      badge="Ayuda y Contacto"
      title="Soporte ProTrack"
      subtitle="Canales de atención y respuestas rápidas para conductores y administradores que usan ProTrack Conductor."
    >
      <section className="rounded-lg border border-[#DCE3EB] bg-[#F3F5F7] p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[#10243A]">Contacto directo</h2>
        <p className="mt-2 text-[#334155]">
          Escríbenos con el correo asociado a tu cuenta, el nombre de tu empresa y una
          breve descripción del caso (o captura de pantalla si aplica):
        </p>
        <p className="mt-3">
          <a
            href="mailto:contacto@zekrost.com"
            className="inline-flex items-center rounded-md bg-[#1763E6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1253C5] transition-colors"
          >
            contacto@zekrost.com
          </a>
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-[#10243A]">Preguntas frecuentes</h2>

        <div className="space-y-2 border-b border-[#DCE3EB] pb-4">
          <h3 className="font-semibold text-[#10243A]">
            No tengo cuenta o no puedo iniciar sesión en la app móvil
          </h3>
          <p className="text-[#334155]">
            <strong>ProTrack Conductor</strong> no permite registro público. Tu cuenta de
            conductor debe ser creada y activada por el administrador de tu empresa
            logística desde el panel web.
          </p>
        </div>

        <div className="space-y-2 border-b border-[#DCE3EB] pb-4">
          <h3 className="font-semibold text-[#10243A]">
            ¿Cuándo comparte mi ubicación GPS la aplicación?
          </h3>
          <p className="text-[#334155]">
            Solo cuando pulsas <strong>Iniciar ruta</strong>. Durante el recorrido verás
            una notificación fija en tu teléfono indicando que el rastreo está activo y
            puedes detenerlo en cualquier momento desde la app o desde el botón{" "}
            <strong>Detener</strong> de la notificación.
          </p>
        </div>

        <div className="space-y-2 border-b border-[#DCE3EB] pb-4">
          <h3 className="font-semibold text-[#10243A]">
            ¿Qué ocurre si pierdo señal 3G/4G en ruta?
          </h3>
          <p className="text-[#334155]">
            Las ubicaciones, paradas, entregas e incidencias se guardan en una cola local
            en tu dispositivo y se sincronizan automáticamente al recuperar conexión.
            Evita cerrar sesión si aún tienes registros pendientes por sincronizar.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-[#10243A]">
            ¿Cómo solicito actualización o eliminación de mis datos personales?
          </h3>
          <p className="text-[#334155]">
            Consulta nuestra{" "}
            <Link href="/privacidad" className="font-medium text-[#1763E6] hover:underline">
              Política de Privacidad
            </Link>{" "}
            o envía tu solicitud ARCO (Ley 1581 de 2012) a{" "}
            <a
              href="mailto:contacto@zekrost.com"
              className="font-medium text-[#1763E6] hover:underline"
            >
              contacto@zekrost.com
            </a>
            .
          </p>
        </div>
      </section>
    </LegalPageShell>
  );
}
