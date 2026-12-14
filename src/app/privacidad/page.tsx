import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Cómo PrimeTech Solutions trata los datos de sus clientes y de las cuentas de Facebook, Instagram y WhatsApp que se conectan a sus aplicaciones.",
  alternates: { canonical: "/privacidad" },
};

export default function PrivacidadPage() {
  const mail = <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>;
  return (
    <div className="sitio">
      <div className="dentro">
        <div className="texto">
          <h1>Política de privacidad</h1>
          <p>
            Esta política aplica al sitio {siteConfig.domain.replace("https://", "")} y a las aplicaciones de {siteConfig.name}, incluida
            nuestra aplicación de mensajes que se conecta con Facebook, Instagram y WhatsApp para contestar a los clientes de
            nuestros usuarios.
          </p>

          <h2>Quién es responsable de tus datos</h2>
          <p>
            Demian Mora, que opera como {siteConfig.name}, con domicilio en {siteConfig.location}. Para cualquier tema de datos
            personales escríbenos a {mail}.
          </p>

          <h2>Qué datos recibimos</h2>
          <ul>
            <li>Los que escribes en nuestros formularios o nos mandas por WhatsApp o correo: nombre, correo, teléfono, empresa y tu mensaje.</li>
            <li>Si ya eres cliente: tus solicitudes de soporte, los archivos que adjuntas y los datos para cobrarte.</li>
            <li>
              Si conectas tu página de Facebook, tu cuenta de Instagram o tu número de WhatsApp a nuestra aplicación: el nombre e
              identificador de la página o cuenta, el permiso (token) que Meta nos da para responder en tu nombre, y los mensajes y
              comentarios que reciben, con el nombre público e identificador de quien los escribe.
            </li>
            <li>Datos de navegación, como las páginas que visitas y si tocas el botón de WhatsApp.</li>
          </ul>
          <p>No pedimos datos sensibles. Por favor no los incluyas en tus mensajes.</p>

          <h2>Para qué los usamos</h2>
          <ul>
            <li>Contestarte, cotizar, dar el servicio que contratas y atender el soporte.</li>
            <li>
              En la aplicación de mensajes: recibir los mensajes y comentarios de tus cuentas, contestarlos de forma automática o
              con ayuda de inteligencia artificial según las reglas que tú configures, y pasar la conversación a una persona de tu
              equipo cuando haga falta.
            </li>
            <li>Llevar el control de pagos y cumplir obligaciones legales.</li>
            <li>De forma opcional, medir nuestros anuncios y mejorar el sitio. Puedes pedir que no los usemos para esto.</li>
          </ul>
          <p>
            No usamos los datos de Facebook, Instagram o WhatsApp para publicidad, no los vendemos y no los usamos para nada distinto
            de dar el servicio que tú activaste.
          </p>

          <h2>Con quién se comparten</h2>
          <p>
            No vendemos tus datos. Usamos proveedores que los guardan o procesan por nosotros para que el servicio funcione:
            alojamiento y formularios (Netlify), base de datos (Supabase), servidores propios para automatizaciones, correo
            (Google y Zoho), avisos internos (ntfy) y, cuando la respuesta automática usa inteligencia artificial, el proveedor del
            modelo de IA, que solo recibe el texto necesario para contestar. Los mensajes viajan por las plataformas de Meta
            (Facebook, Instagram y WhatsApp). También podemos entregarlos si una autoridad lo pide conforme a la ley.
          </p>

          <h2>Cuánto tiempo los guardamos y cómo los protegemos</h2>
          <p>
            Guardamos los datos mientras dure el servicio y lo necesario para cumplir obligaciones legales. Los permisos de Meta se
            guardan cifrados y con acceso restringido. Si desconectas tu cuenta o cancelas el servicio, borramos sus permisos y
            mensajes en un máximo de 30 días.
          </p>

          <h2>Cookies y medición</h2>
          <p>
            El sitio usa el Píxel de Meta, que registra visitas y contactos para medir anuncios. Puedes bloquearlo desde la
            configuración de tu navegador; el sitio funciona igual.
          </p>

          <h2>Tus derechos y cómo borrar tus datos</h2>
          <p>
            Puedes pedir acceso a tus datos, corregirlos, cancelarlos u oponerte a su uso (derechos ARCO), o retirar tu
            consentimiento. Escribe a {mail} con tu nombre, qué quieres hacer y un medio para contestarte. Respondemos en un máximo
            de 20 días hábiles. Para borrar los datos de una cuenta de Facebook, Instagram o WhatsApp sigue los pasos de{" "}
            <Link href="/eliminacion-de-datos">eliminación de datos</Link>.
          </p>

          <h2>Cambios a esta política</h2>
          <p>
            Si algo cambia, lo publicamos en esta misma página. También puedes consultar nuestro{" "}
            <Link href="/aviso-de-privacidad">aviso de privacidad</Link> y los <Link href="/terminos">términos del servicio</Link>.
            Última actualización: 14 de diciembre de 2026.
          </p>
        </div>
      </div>
    </div>
  );
}
