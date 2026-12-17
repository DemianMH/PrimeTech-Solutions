import { Conectar } from "@/components/conector/Conectar";
import type { Datos } from "@/components/conector/comun";
import { cx } from "@/lib/conector/base";
import { CONFIG_PAGINAS, CONFIG_WHATSAPP } from "@/lib/conector/config";
import { textos } from "@/lib/conector/textos";
import { esEnlace } from "@/lib/conector/sesion";
import { whatsappUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ enlace: string }>; searchParams: Promise<{ r?: string; lang?: string }> };

export default async function ConectarPage({ params, searchParams }: Props) {
  const { enlace } = await params;
  const { r, lang } = await searchParams;
  const en = lang === "en";
  const t = textos[en ? "en" : "es"];
  let datos: Datos | null = null;
  let caido = false;
  if (esEnlace(enlace))
    datos = await cx<Datos | null>("enlace", { p_enlace: enlace }).catch((e) => {
      console.error("conectar", e);
      caido = true;
      return null;
    });
  if (!datos)
    return (
      <section className="cx-caja cx-centro">
        <h1>{caido ? t.caido : enlace === "vencido" ? t.vencido : t.noValido}</h1>
        <p>{caido ? t.caidoTexto : enlace === "vencido" ? t.vencidoTexto : t.noValidoTexto}</p>
        {!caido && enlace !== "vencido" && <a className="cx-boton" href={whatsappUrl("Hola, mi enlace para conectar mis cuentas no abre.")} target="_blank" rel="noreferrer">WhatsApp</a>}
      </section>
    );
  return <Conectar enlace={enlace} datos={datos} resultado={r} en={en} configWhatsapp={CONFIG_WHATSAPP} hayPaginas={Boolean(CONFIG_PAGINAS)} />;
}
