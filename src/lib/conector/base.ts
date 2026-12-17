import { supabaseServer } from "@/lib/supabase";
import { llaveBase } from "./cifrado";

export type Canal = {
  id: string; proyecto_id: string; tipo: "facebook" | "instagram" | "whatsapp"; externo_id: string; cuenta_id: string;
  nombre: string; token_cifrado: string; estado: string; bandeja: boolean;
};

/** Llama una función cx_* de la base de datos con la llave del servidor. */
export async function cx<T>(funcion: string, datos: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabaseServer().rpc(`cx_${funcion}`, { p_llave: llaveBase(), ...datos });
  if (error) throw new Error(error.message);
  return data as T;
}

export const contexto = (c: { tipo: string; externo_id: string }) => `${c.tipo}:${c.externo_id}`;
