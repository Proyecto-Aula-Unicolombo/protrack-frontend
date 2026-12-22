import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/modules/shared/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Términos y Condiciones — ProTrack",
  description:
    "Términos y condiciones de uso de la plataforma SaaS ProTrack y la aplicación móvil ProTrack Conductor.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      badge="Términos del Servicio"
      title="Términos y Condiciones de Uso"
      subtitle="Condiciones que rigen el acceso y uso de la plataforma web ProTrack y la aplicación móvil ProTrack Conductor."
    >
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">1. Objeto del servicio</h2>
        <p>
          ProTrack otorga una licencia no exclusiva, intransferible y revocable para
          utilizar su software de gestión logística de última milla (panel web, portales
          B2B/B2C, API y aplicación Android <strong>ProTrack Conductor</strong>) de
          acuerdo con el plan contratado y los presentes términos.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          2. Cuentas, roles y acceso a la app móvil
        </h2>
        <ul className="list-disc space-y-1.5 pl-6 text-[#334155]">
          <li>
            Cada empresa cliente (<em>tenant</em>) es responsable de la veracidad de los
            datos registrados, la gestión de usuarios/invitaciones y la custodia de sus
            credenciales y llaves API.
          </li>
          <li>
            La aplicación <strong>ProTrack Conductor</strong> es de uso exclusivo para
            conductores autorizados y mayores de edad (18+) vinculados a un operador
            logístico cliente de ProTrack. No permite registro público desde la app.
          </li>
          <li>
            El conductor debe custodiar sus credenciales y cerrar sesión al terminar su
            jornada, especialmente en dispositivos compartidos.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          3. Uso aceptable y seguridad vial
        </h2>
        <ul className="list-disc space-y-1.5 pl-6 text-[#334155]">
          <li>
            Se prohíbe manipular o simular coordenadas GPS, intentar eludir el aislamiento
            multi-empresa, usar la plataforma para actividades ilícitas o realizar pruebas
            de carga no autorizadas.
          </li>
          <li>
            El conductor debe operar la aplicación móvil únicamente cuando esté detenido
            en un lugar seguro y cumpliendo las normas de tránsito vigentes.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          4. Planes SaaS, pagos y cancelación
        </h2>
        <p>
          Las suscripciones SaaS para operadores logísticos contemplan ciclos mensuales o
          anuales, prueba gratuita inicial cuando aplique, impuestos vigentes (IVA en
          Colombia) y periodo de gracia ante vencimiento. La cancelación puede solicitarse
          en cualquier momento con efecto al cierre del periodo facturado.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          5. Propiedad intelectual y datos
        </h2>
        <p>
          El código fuente, las marcas, el diseño y los elementos gráficos de ProTrack
          pertenecen a sus titulares. Los datos operativos, órdenes, evidencias y registros
          comerciales ingresados por cada operador logístico pertenecen exclusivamente a
          dicho cliente.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          6. Limitación de responsabilidad y privacidad
        </h2>
        <p>
          La disponibilidad y precisión del seguimiento GPS dependen de la señal satelital,
          del dispositivo móvil, de la red del operador celular y de proveedores cloud de
          terceros. El tratamiento de datos personales se rige por nuestra{" "}
          <Link href="/privacidad" className="font-medium text-[#1763E6] hover:underline">
            Política de Privacidad
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">7. Contacto</h2>
        <p>
          Para dudas sobre estos términos o solicitudes administrativas, contáctanos en{" "}
          <a
            href="mailto:contacto@zekrost.com"
            className="font-medium text-[#1763E6] hover:underline"
          >
            contacto@zekrost.com
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
