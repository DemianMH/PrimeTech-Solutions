import { createHmac } from "node:crypto";

/** Firma de los botones de las alertas: autoriza solo ese pago/cobro en esa fecha. */
export function alertSig(kind: string, id: string, date: string) {
  return createHmac("sha256", process.env.DIGEST_SECRET || "").update(`${kind}:${id}:${date}`).digest("hex").slice(0, 32);
}
