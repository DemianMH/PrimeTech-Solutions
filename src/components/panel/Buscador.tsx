"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase";
import { TICKET_STATUS, STAGES } from "@/lib/tickets";
import { Empty, Modal } from "./ui";

type Hallazgo = { href: string; titulo: string; tipo: string };
const ATAJOS: Hallazgo[] = [
  { href: "/panel/tickets?nuevo=1", titulo: "Crear un ticket", tipo: "Acción" },
  { href: "/panel/contabilidad", titulo: "Ver ingresos y gastos", tipo: "Ir a" },
  { href: "/panel/pagos", titulo: "Ver qué falta pagar", tipo: "Ir a" },
];
const PANTALLAS: Hallazgo[] = [
  ["/panel", "Inicio"],
  ["/panel/tickets", "Tickets"],
  ["/panel/proyectos", "Proyectos"],
  ["/panel/clientes", "Clientes"],
  ["/panel/contabilidad", "Contabilidad, ingresos y gastos"],
  ["/panel/suscripciones", "Suscripciones"],
  ["/panel/pagos", "Pagos por hacer"],
  ["/panel/marketing", "Marketing, videos y redes"],
  ["/panel/conexiones", "Conexiones de Facebook, Instagram y WhatsApp"],
].map(([href, titulo]) => ({ href, titulo, tipo: "Pantalla" }));
const plano = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Busca clientes, proyectos y tickets desde cualquier pantalla (Ctrl K). */
export function Buscador() {
  const [abierto, setAbierto] = useState(false);
  const [q, setQ] = useState("");
  const [todo, setTodo] = useState<Hallazgo[] | null>(null);
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAbierto((v) => !v);
      }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    setQ("");
    const sb = supabaseBrowser();
    Promise.all([
      sb.from("clients").select("id,name").order("name"),
      sb.from("projects").select("id,name,stage,clients(name)").order("created_at", { ascending: false }),
      sb.from("tickets").select("id,number,subject,status").order("created_at", { ascending: false }).limit(300),
    ]).then(([c, p, t]) =>
      setTodo([
        ...((c.data || []) as { id: string; name: string }[]).map((x) => ({ href: `/panel/clientes/${x.id}`, titulo: x.name, tipo: "Cliente" })),
        ...((p.data || []) as unknown as { name: string; stage: string; clients: { name: string } | null }[]).map((x) => ({
          href: "/panel/proyectos",
          titulo: [x.name, x.clients?.name].filter(Boolean).join(" · "),
          tipo: `Proyecto, ${STAGES[x.stage]?.label.toLowerCase()}`,
        })),
        ...((t.data || []) as { id: string; number: number; subject: string; status: string }[]).map((x) => ({
          href: `/panel/tickets/${x.id}`,
          titulo: `#${x.number} ${x.subject}`,
          tipo: `Ticket, ${TICKET_STATUS[x.status]?.label.toLowerCase()}`,
        })),
      ])
    );
  }, [abierto]);

  const s = plano(q.trim());
  const ver = s ? [...PANTALLAS, ...(todo || [])].filter((h) => plano(h.titulo).includes(s)).slice(0, 12) : ATAJOS;
  const mover = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const l = Array.from(lista.current?.querySelectorAll("a") || []);
    const i = l.indexOf(document.activeElement as HTMLAnchorElement) + (e.key === "ArrowDown" ? 1 : -1);
    e.preventDefault();
    l[Math.max(0, Math.min(l.length - 1, i))]?.focus();
  };

  return (
    <>
      <button type="button" className="pa-busca" onClick={() => setAbierto(true)}>
        <Search size={17} aria-hidden="true" /> Buscar <kbd>Ctrl K</kbd>
      </button>
      {abierto && createPortal(
        <Modal title="Buscar" onClose={() => setAbierto(false)}>
          <div onKeyDown={mover}>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && lista.current?.querySelector("a")?.click()}
              placeholder="Cliente, proyecto o ticket"
              aria-label="Cliente, proyecto o ticket"
            />
            {s && todo && !ver.length ? (
              <Empty>No encontré nada con «{q}».</Empty>
            ) : (
              <ul className="pa-hallazgos" ref={lista}>
                {ver.map((h, i) => (
                  <li key={i}>
                    <Link href={h.href} onClick={() => setAbierto(false)}>
                      {h.titulo} <small>{h.tipo}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Modal>,
        document.querySelector(".pa-app") || document.body
      )}
    </>
  );
}
