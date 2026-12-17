import { createHmac } from "node:crypto";

// Cada 10 minutos: vuelve a entregar a n8n los mensajes que no se pudieron entregar a la primera.
export default async () => {
  const llave = process.env.CONECTOR_LLAVE || "";
  if (llave.length < 40) return new Response("Conector sin configurar");
  const sitio = process.env.CONECTOR_SITIO || "https://primetechsolutionsmx.org";
  const r = await fetch(`${sitio}/api/conector/reintentos`, {
    method: "POST",
    headers: { Authorization: `Bearer ${createHmac("sha256", llave).update("reintentos").digest("hex")}` },
  });
  return new Response(await r.text(), { status: r.status });
};

export const config = { schedule: "*/10 * * * *" };
