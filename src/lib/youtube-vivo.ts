import { supabaseServer } from "@/lib/supabase";

// Listas públicas del canal: los 15 Shorts más nuevos y los 15 más vistos. No piden clave y YouTube las renueva cada 15 minutos.
const CANAL = "o1BWqilY_pDqHLSSEYQlEA";
const LISTAS = [`UUSH${CANAL}`, `UUPS${CANAL}`];

type Vista = { yt: string; views: number; likes: number | null };

async function leer(lista: string): Promise<Vista[]> {
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${lista}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`YouTube respondió ${r.status}`);
  return (await r.text())
    .split("<entry>")
    .slice(1)
    .flatMap((e) => {
      const yt = e.match(/<yt:videoId>([\w-]{11})</)?.[1];
      const views = e.match(/<media:statistics views="(\d+)"/)?.[1];
      const likes = e.match(/<media:starRating count="(\d+)"/)?.[1];
      return yt && views ? [{ yt, views: Number(views), likes: likes ? Number(likes) : null }] : [];
    });
}

/** Lee las vistas públicas de YouTube y las guarda en el panel. Si una lista falla, usa la otra. */
export async function actualizarYoutube() {
  const r = await Promise.allSettled(LISTAS.map(leer));
  const videos = new Map<string, Vista>();
  for (const x of r)
    if (x.status === "fulfilled") for (const v of x.value) if (v.views >= (videos.get(v.yt)?.views ?? 0)) videos.set(v.yt, v);
  if (!videos.size) throw new Error("YouTube no entregó datos");
  const { data, error } = await supabaseServer().rpc("mk_youtube", { p_secret: process.env.DIGEST_SECRET, p: [...videos.values()] });
  if (error) throw new Error(error.message);
  return data as { ok: boolean; actualizados: number; sin_registrar: number };
}
