import { createHmac } from "node:crypto";

// Cada 15 minutos: pide al sitio que lea las vistas de YouTube y las guarde en el panel.
export default async () => {
  const secreto = process.env.DIGEST_SECRET;
  if (!secreto) return new Response("Falta configuración", { status: 500 });
  const r = await fetch("https://primetechsolutionsmx.org/api/marketing/youtube", {
    method: "POST",
    headers: { Authorization: `Bearer ${createHmac("sha256", secreto).update("marketing").digest("hex")}` },
  });
  return new Response(await r.text(), { status: r.status });
};

export const config = { schedule: "*/15 * * * *" };
