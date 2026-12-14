import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig, whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Eliminación de datos",
  description: "Cómo pedir que PrimeTech Solutions borre tus datos y los de tus cuentas de Facebook, Instagram o WhatsApp conectadas a su aplicación.",
  alternates: { canonical: "/eliminacion-de-datos" },
};

type PageProps = { searchParams: Promise<{ codigo?: string }> };

export default async function EliminacionPage({ searchParams }: PageProps) {
  const codigo = ((await searchParams).codigo || "").replace(/[^\w-]/g, "").slice(0, 40);
  const asunto = encodeURIComponent(codigo ? `Eliminación de datos · ${codigo}` : "Eliminación de datos");
  const mail = <a href={`mailto:${siteConfig.email}?subject=${asunto}`}>{siteConfig.email}</a>;
  return (
    <div className="sitio">
      <div className="dentro">
        <div className="texto">
          <h1>Eliminación de datos</h1>
          {codigo && (
            <p>
              <strong>Recibimos tu solicitud. Código de confirmación: {codigo}.</strong> Borramos tus datos en un máximo de 30 días;
              si quieres saber cómo va, escríbenos con ese código.
            </p>
          )}
          <p>
            Puedes pedir que borremos los datos que tenemos de ti o de las cuentas de Facebook, Instagram o WhatsApp que conectaste a
            la aplicación de {siteConfig.name}.
          </p>

          <h2>Opción 1: desde Facebook</h2>
          <ul>
            <li>Entra a Facebook y abre Configuración y privacidad → Configuración → Integraciones comerciales (o Apps y sitios web).</li>
            <li>Busca la aplicación de {siteConfig.name} y toca Eliminar.</li>
            <li>Marca la opción para borrar también la actividad y confirma. Meta nos avisa y borramos tus datos.</li>
          </ul>
          <p>En Instagram el camino es Configuración → Permisos de apps y sitios web → Apps y sitios web → Eliminar.</p>

          <h2>Opción 2: escríbenos</h2>
          <p>
            Manda un correo a {mail} o un mensaje por{" "}
            <a href={whatsappUrl("Hola PrimeTech, quiero que borren mis datos.")} target="_blank" rel="noreferrer">
              WhatsApp
            </a>{" "}
            con tu nombre, el nombre de la página o cuenta de Instagram y el correo o teléfono con el que te registraste.
          </p>

          <h2>Qué borramos</h2>
          <ul>
            <li>El permiso (token) que Meta nos dio para tu página o cuenta, para que ya no podamos leer ni responder mensajes.</li>
            <li>Los mensajes, comentarios y contactos guardados de esa página o cuenta.</li>
            <li>Tus datos de contacto y la configuración de tus respuestas automáticas.</li>
          </ul>
          <p>
            Solo conservamos lo que la ley nos obliga a guardar, como facturas y registros de pago. Lo hacemos en un máximo de 30
            días y te confirmamos por el mismo medio. Más detalles en la <Link href="/privacidad">política de privacidad</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
