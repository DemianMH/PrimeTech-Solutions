// Notificaciones al celular con ntfy (https://ntfy.sh). El tema es privado: quien lo conoce recibe los avisos.

const SERVER = process.env.NTFY_SERVER || "https://ntfy.sh";

type Push = {
  title: string;
  message: string;
  priority?: 1 | 2 | 3 | 4 | 5; // 5 = urgente (suena aunque esté en silencio según el teléfono)
  tags?: string[]; // emojis de ntfy: ticket, moneybag, warning, speech_balloon…
  click?: string; // al tocar la notificación abre esta URL
};

export async function sendPush({ title, message, priority = 3, tags = [], click }: Push) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return { sent: false, reason: "Falta NTFY_TOPIC" };
  try {
    const r = await fetch(SERVER, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.NTFY_TOKEN ? { Authorization: `Bearer ${process.env.NTFY_TOKEN}` } : {}),
      },
      body: JSON.stringify({ topic, title, message: message.slice(0, 3000), priority, tags, click }),
      signal: AbortSignal.timeout(8000),
    });
    return { sent: r.ok, reason: r.ok ? undefined : `ntfy ${r.status}` };
  } catch (e) {
    console.error("sendPush", e);
    return { sent: false, reason: String(e) };
  }
}

export const PRIORITY_PUSH: Record<string, 1 | 2 | 3 | 4 | 5> = { baja: 2, normal: 3, alta: 4, urgente: 5 };
