import type { Metadata } from "next";
import { LegalPageShell } from "@/modules/shared/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Política de Privacidad — ProTrack",
  description:
    "Política de privacidad y tratamiento de datos personales de ProTrack y la aplicación móvil ProTrack Conductor (com.zekrost.protrack).",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      badge="Privacidad y Habeas Data · Ley 1581"
      title="Política de Privacidad"
      subtitle="Cómo recopilamos, usamos, protegemos y conservamos los datos en la plataforma web ProTrack y en la aplicación móvil ProTrack Conductor (com.zekrost.protrack)."
    >
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          1. Responsable y canal de contacto
        </h2>
        <p>
          Esta política aplica a la plataforma SaaS <strong>ProTrack</strong> (
          <a
            href="https://protrack.zekrost.com"
            className="text-[#1763E6] hover:underline"
          >
            https://protrack.zekrost.com
          </a>
          ) y a la aplicación Android <strong>ProTrack Conductor</strong> (identificador{" "}
          <code className="rounded bg-[#EEF1F5] px-1.5 py-0.5 text-sm">
            com.zekrost.protrack
          </code>
          ). Para cualquier consulta, reclamo o ejercicio de derechos de protección de
          datos, escríbenos a{" "}
          <a
            href="mailto:contacto@zekrost.com"
            className="font-medium text-[#1763E6] hover:underline"
          >
            contacto@zekrost.com
          </a>
          .
        </p>
        <ul className="list-disc space-y-1.5 pl-6 text-[#334155]">
          <li>
            Respecto a los datos de administradores y facturación SaaS de cada empresa
            cliente (<em>tenant</em>), <strong>ProTrack</strong> actúa como{" "}
            <strong>Responsable del tratamiento</strong>.
          </li>
          <li>
            Respecto a los datos operativos de conductores, remitentes y destinatarios
            gestionados por un operador logístico, <strong>el operador logístico</strong>{" "}
            actúa como <strong>Responsable</strong> y <strong>ProTrack</strong> actúa
            como <strong>Encargado del tratamiento</strong>.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          2. Datos que recopila la aplicación móvil ProTrack Conductor
        </h2>
        <p>
          La aplicación móvil está dirigida exclusivamente a conductores autorizados por
          empresas clientes de ProTrack. No permite el registro público desde la app; las
          cuentas son creadas previamente por el administrador de cada empresa.
        </p>
        <div className="overflow-x-auto rounded-lg border border-[#DCE3EB]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#EEF1F5] text-[#10243A]">
              <tr>
                <th className="px-4 py-3 font-semibold">Tipo de dato</th>
                <th className="px-4 py-3 font-semibold">Obligatoriedad</th>
                <th className="px-4 py-3 font-semibold">Finalidad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EB] text-[#334155]">
              <tr>
                <td className="px-4 py-3 font-medium">
                  Ubicación precisa y aproximada (GPS)
                </td>
                <td className="px-4 py-3">Obligatorio durante ruta activa</td>
                <td className="px-4 py-3">
                  Seguimiento en tiempo real de entregas, cálculo de avance y registro
                  georreferenciado de paradas, entregas e incidencias.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">
                  Nombre y correo electrónico
                </td>
                <td className="px-4 py-3">Obligatorio</td>
                <td className="px-4 py-3">
                  Autenticación, identificación del conductor y gestión de la cuenta.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">
                  Teléfono y número de licencia
                </td>
                <td className="px-4 py-3">Opcional</td>
                <td className="px-4 py-3">
                  Contacto operativo y control administrativo de flota.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">
                  Fotografías (cámara o galería)
                </td>
                <td className="px-4 py-3">Obligatoria en entrega / opcional en incidencia</td>
                <td className="px-4 py-3">
                  Evidencia verificable de entrega (POD) y documentación de novedades en
                  ruta.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">
                  Firma digital y observaciones
                </td>
                <td className="px-4 py-3">Opcional</td>
                <td className="px-4 py-3">
                  Respaldo de recepción conforme a la Ley 527 de 1999 (mensajes de datos).
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">
                  Identificadores técnicos internos
                </td>
                <td className="px-4 py-3">Obligatorio</td>
                <td className="px-4 py-3">
                  ID de usuario, conductor y sesión GPS para sincronización segura y
                  auditoría.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          3. Uso de ubicación en primer plano y segundo plano
        </h2>
        <p>
          <strong>ProTrack Conductor</strong> recopila datos de ubicación GPS{" "}
          <strong>
            únicamente cuando el conductor inicia manualmente una ruta activa
          </strong>
          , incluso si minimiza la aplicación o apaga la pantalla durante el recorrido.
          Mientras el rastreo está activo se ejecuta un{" "}
          <strong>servicio en primer plano (Foreground Service)</strong> que muestra una
          notificación fija en el dispositivo con la opción de <strong>Detener</strong>{" "}
          el seguimiento en cualquier momento.
        </p>
        <p>
          Antes de solicitar los permisos del sistema por primera vez, la app muestra un
          aviso destacado explicando esta recopilación. Si se pierde la conexión móvil,
          los puntos GPS se almacenan temporalmente en una cola local privada del
          dispositivo y se sincronizan al recuperar señal.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          4. Permisos del dispositivo Android
        </h2>
        <ul className="list-disc space-y-1.5 pl-6 text-[#334155]">
          <li>
            <strong>Ubicación precisa y aproximada:</strong> rastrear el recorrido durante
            una orden activa y asociar coordenadas a entregas e incidencias.
          </li>
          <li>
            <strong>Servicio en primer plano de ubicación y notificaciones:</strong>{" "}
            mantener el rastreo estable durante la ruta y mostrar siempre al conductor el
            indicador persistente.
          </li>
          <li>
            <strong>Cámara:</strong> capturar la fotografía de evidencia de entrega (POD)
            o de una incidencia.
          </li>
          <li>
            <strong>Internet y estado de red:</strong> sincronizar órdenes, ubicaciones y
            comprobantes con el servidor y gestionar la cola offline.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          5. No publicidad, no venta de datos y proveedores
        </h2>
        <p>
          <strong>ProTrack Conductor no muestra anuncios</strong>, no integra SDKs de
          publicidad ni vende o cede datos personales a terceros con fines comerciales.
        </p>
        <p>
          Los datos se tratan únicamente dentro de la operación del operador logístico
          correspondiente y con proveedores tecnológicos de infraestructura bajo
          contratos de confidencialidad y seguridad (alojamiento backend, base de datos
          PostgreSQL/PostGIS y almacenamiento de archivos; y, si el operador los activa,
          servicios opcionales de mapas, correo, SMS o WhatsApp).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          6. Seguridad de la información
        </h2>
        <ul className="list-disc space-y-1.5 pl-6 text-[#334155]">
          <li>Tránsito cifrado mediante HTTPS/TLS en producción.</li>
          <li>
            Aislamiento multi-empresa por <code className="text-sm">tenant_id</code> y
            políticas RLS en PostgreSQL.
          </li>
          <li>
            Contraseñas protegidas con bcrypt, tokens de sesión opacos y credenciales de
            integraciones cifradas con AES-256-GCM.
          </li>
          <li>
            Evidencias POD resguardadas con huella criptográfica SHA-256.
          </li>
          <li>
            En Android: almacenamiento seguro de sesión,{" "}
            <code className="text-sm">allowBackup=false</code>, base de cola GPS fuera de
            copias de seguridad y <strong>purga automática de colas pendientes al cerrar
            sesión</strong> para proteger dispositivos compartidos.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          7. Conservación y derechos de los titulares (ARCO)
        </h2>
        <p>
          Los datos operativos y comprobantes de entrega se conservan durante la vigencia
          de la relación contractual con el operador logístico y por el plazo exigido por
          normas legales, tributarias o probatorias aplicables (incluyendo auditoría
          operativa).
        </p>
        <p>
          Conforme a la <strong>Ley 1581 de 2012 y el Decreto 1377 de 2013</strong>{" "}
          (Colombia), puedes solicitar conocer, actualizar, rectificar, revocar la
          autorización o suprimir tus datos personales (salvo deber legal o contractual de
          conservación) escribiendo a{" "}
          <a
            href="mailto:contacto@zekrost.com"
            className="font-medium text-[#1763E6] hover:underline"
          >
            contacto@zekrost.com
          </a>
          . Cuando actúemos como Encargado, trasladaremos tu solicitud al operador
          logístico responsable en los plazos de ley.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-[#10243A]">
          8. Cambios a esta política
        </h2>
        <p>
          Podemos actualizar esta política para reflejar mejoras técnicas o requisitos
          normativos. La versión vigente siempre estará disponible en esta página con su
          fecha de última actualización.
        </p>
      </section>
    </LegalPageShell>
  );
}
