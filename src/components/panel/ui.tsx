"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase";

/* ---------- Piezas visuales ---------- */

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span className="pa-badge" style={{ ["--c" as string]: color }}>
      <i /> <span>{label}</span>
    </span>
  );
}

/** Cifra con su nombre. `help` explica en palabras sencillas de dónde sale. */
export function Stat({ label, value, hint, accent, help }: { label: string; value: ReactNode; hint?: ReactNode; accent?: string; help?: string }) {
  // «$1,200.00 + USD 50.00»: los dólares van en su propio renglón.
  const [pesos, dolares] = typeof value === "string" ? value.split(" + ") : [value];
  return (
    <div className="pa-stat" style={accent ? { ["--c" as string]: accent } : undefined}>
      <span>
        <i /> {label}
        {help && (
          <details className="pa-ayuda" onBlur={(e) => (e.currentTarget.open = false)}>
            <summary aria-label={`Qué significa ${label}`}>?</summary>
            <p>{help}</p>
          </details>
        )}
      </span>
      <strong>{pesos}</strong>
      {dolares && <em>+ {dolares}</em>}
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="pa-empty">{children}</div>;
}

/** Aviso visible cuando una consulta falla (antes se veía como si no hubiera datos). */
export function LoadError({ msg, onRetry }: { msg: string; onRetry?: () => void }) {
  return (
    <div className="pa-loaderror" role="alert">
      <strong>No se pudieron cargar los datos.</strong>
      <p>{friendlyError(msg)}</p>
      {onRetry && (
        <button type="button" className="pa-btn small" onClick={onRetry}>
          Intentar de nuevo
        </button>
      )}
    </div>
  );
}

/** Renglón de tabla que se abre con clic o con Enter. */
export const rowProps = (open: () => void) => ({
  onClick: open,
  tabIndex: 0,
  onKeyDown: (e: RKeyboardEvent) => {
    if (e.key === "Enter" && e.target === e.currentTarget) open();
  },
});

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <header className="pa-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="pa-head-actions">{actions}</div>}
    </header>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Teclado: Esc cierra, Tab se queda dentro de la ventana y al cerrar el foco regresa a donde estaba.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const items = () =>
      Array.from(box.current?.querySelectorAll<HTMLElement>("input,select,textarea,button,a[href]") || []).filter((el) => !el.hasAttribute("disabled") && el.offsetParent);
    (items().find((el) => /INPUT|SELECT|TEXTAREA/.test(el.tagName)) || items()[0])?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab") return;
      const l = items();
      if (!l.length) return;
      const edge = e.shiftKey ? l[0] : l[l.length - 1];
      if (document.activeElement === edge || !box.current?.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? l[l.length - 1] : l[0]).focus();
      }
    };
    window.addEventListener("keydown", k);
    return () => {
      window.removeEventListener("keydown", k);
      before?.focus?.();
    };
  }, []);
  return (
    <div className="pa-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} className={`pa-modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button type="button" className="pa-icon" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

/* ---------- Formulario genérico ---------- */

export type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "date" | "textarea" | "select" | "checkbox" | "color" | "url";
  /** Opciones; las que traen `scope` solo se muestran cuando el campo «scope» del formulario coincide. */
  options?: { value: string; label: string; scope?: string }[];
  required?: boolean;
  placeholder?: string;
  full?: boolean;
  hint?: string;
};

type Row = Record<string, unknown>;

/** Traduce los errores de la base de datos a algo entendible. */
export function friendlyError(msg: string, fields: Field[] = []) {
  const label = (col: string) => fields.find((f) => f.name === col)?.label || col;
  let m = msg.match(/null value in column "(\w+)"/);
  if (m) return `Falta llenar «${label(m[1])}».`;
  m = msg.match(/violates check constraint "\w*?_(\w+)_check"/);
  if (m) return `El valor de «${label(m[1])}» no es válido.`;
  if (/duplicate key/.test(msg)) return "Ya existe un registro igual.";
  if (/violates foreign key/.test(msg)) return "Este registro está ligado a otros datos (cliente, proyecto o movimientos). Quita esos vínculos primero.";
  if (/invalid input syntax/.test(msg)) return "Hay un dato con formato incorrecto (fecha o número).";
  if (/row-level security|JWT|permission denied/i.test(msg)) return "Tu sesión expiró. Recarga la página y vuelve a entrar.";
  if (/schema cache|does not exist|could not find the (function|table)/i.test(msg)) return "Falta correr la actualización de la base de datos en Supabase (supabase/actualizacion-v4.sql).";
  if (/Failed to fetch|NetworkError/i.test(msg)) return "Sin conexión. Revisa tu internet e inténtalo de nuevo.";
  return msg;
}

export function FormModal({
  title,
  fields,
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  title: string;
  fields: Field[];
  initial?: Row;
  onClose: () => void;
  onSave: (values: Row) => Promise<string | void>;
  onDelete?: () => Promise<string | void>;
}) {
  const [values, setValues] = useState<Row>(() => {
    const v: Row = {};
    fields.forEach((f) => {
      v[f.name] = initial?.[f.name] ?? (f.type === "checkbox" ? false : "");
      // Un select obligatorio muestra su primera opción: el valor guardado debe ser esa misma opción.
      const opts = (f.options || []).filter((o) => !o.scope || !v.scope || o.scope === v.scope);
      if (f.type === "select" && f.required && opts.length && !opts.some((o) => o.value === v[f.name])) v[f.name] = opts[0].value;
    });
    return v;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const optsFor = (f: Field, v: Row = values) => (f.options || []).filter((o) => !o.scope || !v.scope || o.scope === v.scope);
  const set = (name: string, value: unknown) =>
    setValues((p) => {
      const next = { ...p, [name]: value };
      // Si cambia el ámbito, la categoría debe ser una de las que quedan visibles.
      fields.forEach((f) => {
        const o = optsFor(f, next);
        if (f.type === "select" && f.required && o.length && !o.some((x) => x.value === next[f.name])) next[f.name] = o[0].value;
      });
      return next;
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const clean: Row = {};
    const problems: string[] = [];
    fields.forEach((f) => {
      let v = values[f.name];
      if (typeof v === "string") v = v.trim();
      if (f.type === "number" && v !== "" && v != null) {
        const n = Number(v);
        if (!Number.isFinite(n)) problems.push(`«${f.label}» debe ser un número.`);
        else if (f.name === "amount" && n <= 0) problems.push(`«${f.label}» debe ser mayor a 0.`);
        else if (n < 0) problems.push(`«${f.label}» no puede ser negativo.`);
        clean[f.name] = n;
      } else clean[f.name] = v === "" || v === undefined ? null : v;
      if (f.required && f.type !== "checkbox" && clean[f.name] == null) problems.push(`Falta llenar «${f.label}».`);
      if (f.type === "url" && typeof clean[f.name] === "string" && !/^https?:\/\//i.test(clean[f.name] as string)) clean[f.name] = `https://${clean[f.name]}`;
    });
    if (problems.length) {
      setBusy(false);
      return setError(problems.join(" "));
    }
    const err = await onSave(clean);
    setBusy(false);
    if (err) setError(friendlyError(err, fields));
    else onClose();
  };

  return (
    <Modal title={title} onClose={onClose} wide={fields.length > 6}>
      <form className="pa-form" onSubmit={submit}>
        <div className="pa-grid">
          {fields.map((f) => (
            <label key={f.name} className={f.full || f.type === "textarea" ? "full" : f.type === "checkbox" ? "check" : ""}>
              {f.type === "checkbox" ? (
                <>
                  <input type="checkbox" checked={Boolean(values[f.name])} onChange={(e) => set(f.name, e.target.checked)} />
                  <span>{f.label}</span>
                </>
              ) : (
                <>
                  <span>
                    {f.label} {f.required && <em>*</em>}
                  </span>
                  {f.type === "textarea" ? (
                    <textarea value={String(values[f.name] ?? "")} required={f.required} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} />
                  ) : f.type === "select" ? (
                    <select value={String(values[f.name] ?? "")} required={f.required} onChange={(e) => set(f.name, e.target.value)}>
                      {!f.required && <option value="">—</option>}
                      {optsFor(f).map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.type || "text"}
                      step={f.type === "number" ? "0.01" : undefined}
                      value={String(values[f.name] ?? "")}
                      required={f.required}
                      placeholder={f.placeholder}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                  )}
                </>
              )}
              {f.hint && <small>{f.hint}</small>}
            </label>
          ))}
        </div>
        {error && <p className="pa-error" role="alert">{error}</p>}
        <footer>
          {onDelete && (
            <button
              type="button"
              className="pa-btn danger"
              onClick={async () => {
                if (!confirm("¿Eliminar este registro? No se puede deshacer.")) return;
                const err = await onDelete();
                if (err) setError(friendlyError(err, fields));
                else onClose();
              }}
            >
              Eliminar
            </button>
          )}
          <span style={{ flex: 1 }} />
          <button type="button" className="pa-btn ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="pa-btn" disabled={busy}>
            {busy ? "Guardando…" : "Guardar"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}

/* ---------- Datos ---------- */

/** Carga una consulta de Supabase y permite recargarla. */
export function useQuery<T>(run: (sb: ReturnType<typeof supabaseBrowser>) => PromiseLike<{ data: T | null; error: { message: string } | null }>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    const r = await run(supabaseBrowser());
    setData(r.data);
    setError(r.error?.message || "");
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, loading, reload };
}

/** Guarda (inserta o actualiza) y devuelve el mensaje de error, si hubo. */
export async function save(table: string, values: Row, id?: string) {
  const sb = supabaseBrowser();
  const r = id ? await sb.from(table).update(values).eq("id", id) : await sb.from(table).insert(values);
  return r.error?.message;
}

export async function remove(table: string, id: string) {
  const r = await supabaseBrowser().from(table).delete().eq("id", id);
  return r.error?.message;
}

/** Llama a la API de avisos por correo con la sesión del panel. Devuelve si el correo salió de verdad. */
export async function notify(body: Record<string, unknown>) {
  const { data } = await supabaseBrowser().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { sent: false, reason: "Tu sesión expiró" };
  return fetch("/api/panel/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
    .then(async (r) => {
      const j = await r.json().catch(() => ({}));
      return { sent: Boolean(j.sent), reason: String(j.reason || j.error || "") };
    })
    .catch(() => ({ sent: false, reason: "Sin conexión" }));
}

/** Logo del cliente; si no tiene, sus iniciales en su color. */
export function Avatar({ name, color, logo, big }: { name: string; color?: string | null; logo?: string | null; big?: boolean }) {
  return (
    <span className={`pa-avatar ${big ? "big" : ""} ${logo ? "logo" : ""}`} style={{ ["--c" as string]: color || "#0b5fea" }}>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={name} />
      ) : (
        name.slice(0, 2).toUpperCase()
      )}
    </span>
  );
}
