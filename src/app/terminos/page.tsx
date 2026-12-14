import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Términos del servicio",
  description: "Condiciones para usar el sitio y los servicios de PrimeTech Solutions, incluida su aplicación de mensajes para Facebook, Instagram y WhatsApp.",
  alternates: { canonical: "/terminos" },
};

export default function TerminosPage() {
  const mail = <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>;
  return (
    <div className="sitio">
      <div className="dentro">
        <div className="texto">
          <h1>Términos del servicio</h1>
          <p>
            Estos términos aplican al sitio {siteConfig.domain.replace("https://", "")} y a los servicios y aplicaciones de{" "}
            {siteConfig.name}, que opera Demian Mora en {siteConfig.location}. Al usarlos aceptas estas condiciones.
          </p>

          <h2>Qué ofrecemos</h2>
          <p>
            Sitios web, chatbots con inteligencia artificial, automatizaciones, soporte técnico, equipo de cómputo y diseño e
            impresión (Prime Design). El alcance, precio y entregables de cada proyecto se acuerdan por escrito en una cotización
            o contrato antes de empezar; si algo de esa cotización no coincide con estos términos, manda la cotización.
          </p>

          <h2>Aplicación de mensajes para Facebook, Instagram y WhatsApp</h2>
          <ul>
            <li>
              Al conectar tu página o cuenta nos autorizas a recibir sus mensajes y comentarios y a contestarlos en tu nombre según
              las reglas que configures. Puedes desconectarla cuando quieras desde la configuración de tu cuenta de Meta o
              pidiéndonoslo.
            </li>
            <li>
              Debes ser dueño o administrador de las cuentas que conectas y usarlas conforme a las políticas de Meta: no enviar
              spam, no escribir a personas que no te contactaron primero fuera de lo que Meta permite y no compartir contenido
              ilegal o engañoso.
            </li>
            <li>
              Tú eres responsable de la información, precios y promesas que configures en tus respuestas. Las respuestas con
              inteligencia artificial pueden equivocarse; revisa las conversaciones importantes.
            </li>
            <li>
              Meta puede cambiar o limitar sus servicios. No respondemos por caídas, bloqueos o cambios de Facebook, Instagram o
              WhatsApp, aunque te ayudaremos a resolverlos.
            </li>
          </ul>

          <h2>Pagos</h2>
          <ul>
            <li>Los precios se expresan en pesos mexicanos y no incluyen IVA salvo que la cotización diga lo contrario.</li>
            <li>Los proyectos mayores a $2,500 MXN requieren 50% de anticipo y el 50% restante antes de la entrega final.</li>
            <li>
              Los servicios mensuales o anuales se pagan por adelantado y el periodo empieza el día en que se liquida. Si no se
              paga a tiempo, el servicio puede suspenderse hasta regularizarse.
            </li>
          </ul>

          <h2>Cuentas, accesos y contenido</h2>
          <p>
            Cuida tus contraseñas y los enlaces de tu portal de soporte; compártelos solo con tu equipo. El contenido, logotipos y
            datos que nos entregues siguen siendo tuyos, y nos das permiso de usarlos solo para hacer tu proyecto. Al liquidar un
            proyecto te entregamos lo acordado; podemos mostrarlo en nuestro portafolio salvo que nos pidas lo contrario.
          </p>

          <h2>Uso permitido</h2>
          <p>
            No puedes usar nuestros servicios para actividades ilegales, para intentar entrar a sistemas o cuentas ajenas, ni para
            enviar mensajes masivos no solicitados. Podemos suspender el servicio si detectamos ese uso.
          </p>

          <h2>Responsabilidad</h2>
          <p>
            Trabajamos con cuidado y probamos antes de entregar, pero ningún sistema está libre de fallas. Nuestra responsabilidad
            se limita al monto pagado por el servicio en cuestión durante los últimos tres meses. No respondemos por pérdidas
            causadas por servicios de terceros, mal uso o cambios hechos por personas ajenas a nosotros.
          </p>

          <h2>Cancelación</h2>
          <p>
            Puedes cancelar un servicio mensual avisando por escrito con 15 días de anticipación. Los pagos anuales y los anticipos
            de proyectos ya iniciados no son reembolsables. Al cancelar, borramos los datos de tus cuentas conectadas como se
            explica en la <Link href="/privacidad">política de privacidad</Link>.
          </p>

          <h2>Cambios y contacto</h2>
          <p>
            Podemos actualizar estos términos; la versión vigente es la publicada en esta página. Se rigen por las leyes de México y
            cualquier controversia se atenderá en los tribunales de Guadalajara, Jalisco. Dudas: {mail}. Última actualización: 14
            de diciembre de 2026.
          </p>
        </div>
      </div>
    </div>
  );
}
