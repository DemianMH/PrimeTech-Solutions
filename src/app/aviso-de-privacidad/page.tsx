import type { Metadata } from "next";
import { Cubos } from "@/components/site/Marca";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso de privacidad",
  description: "Qué datos personales recibe PrimeTech Solutions, para qué los usa y cómo pedir que se corrijan o se borren.",
  alternates: { canonical: "/aviso-de-privacidad" },
};

export default function PrivacyPage() {
  const mail = <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>;
  return (
    <div className="m">
      <section className="m-hero">
        <Cubos />
        <div className="m-in m-page">
          <h1>Aviso de privacidad</h1>
          <p>Qué datos nos das, para qué los usamos y cómo pedir que los borremos.</p>
        </div>
      </section>
      <section className="m-sec">
        <div className="m-in">
          <div className="m-legal">
            <h2 style={{ marginTop: 0 }}>Quién es responsable de tus datos</h2>
            <p>
              {siteConfig.name}, en {siteConfig.location}. Para cualquier tema de datos personales escríbenos a {mail}.
            </p>
            <h2>Qué datos recibimos</h2>
            <ul>
              <li>Los que escribes en nuestros formularios o nos mandas por WhatsApp o correo: nombre, correo, teléfono, empresa y tu mensaje.</li>
              <li>Si ya eres cliente: tus solicitudes de soporte y los archivos que adjuntas.</li>
              <li>Datos de navegación, como las páginas que visitas y si tocas el botón de WhatsApp.</li>
            </ul>
            <p>No pedimos datos sensibles. Por favor no los incluyas en tus mensajes.</p>
            <h2>Para qué los usamos</h2>
            <ul>
              <li>Contestarte, cotizar, dar el servicio que contratas y atender el soporte.</li>
              <li>Llevar el control de pagos y cumplir obligaciones legales.</li>
              <li>De forma opcional, medir nuestros anuncios y mejorar el sitio. Puedes pedir que no los usemos para esto.</li>
            </ul>
            <h2>Con quién se comparten</h2>
            <p>
              No vendemos tus datos. Usamos proveedores que los guardan o procesan por nosotros para que el sitio funcione:
              alojamiento y formularios (Netlify), base de datos (Supabase), correo (Google) y mensajes (WhatsApp, de Meta).
              También podemos entregarlos si una autoridad lo pide conforme a la ley.
            </p>
            <h2>Cookies y medición</h2>
            <p>
              El sitio usa el Píxel de Meta, que registra visitas y contactos para medir anuncios. Puedes bloquearlo desde la
              configuración de tu navegador; el sitio funciona igual.
            </p>
            <h2>Tus derechos</h2>
            <p>
              Puedes pedir acceso a tus datos, corregirlos, cancelarlos u oponerte a su uso (derechos ARCO), o retirar tu
              consentimiento. Escribe a {mail} con tu nombre, qué quieres hacer y un medio para contestarte. Respondemos en un
              máximo de 20 días hábiles.
            </p>
            <h2>Cambios a este aviso</h2>
            <p>Si algo cambia, lo publicamos en esta misma página. Última actualización: 10 de diciembre de 2026.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
