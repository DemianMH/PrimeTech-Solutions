"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Da `--mx`, `--my` (-1 a 1, suavizados) y `--s` (avance del scroll) a lo que esté adentro, para mover capas a distinta profundidad. */
export function Capas({ children, className = "", as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, id = 0, visible = false;
    const paso = () => {
      x += (tx - x) * 0.07;
      y += (ty - y) * 0.07;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", x.toFixed(4));
      el.style.setProperty("--my", y.toFixed(4));
      el.style.setProperty("--s", Math.max(-1, Math.min(1, -r.top / innerHeight)).toFixed(4));
      id = visible ? requestAnimationFrame(paso) : 0;
    };
    const mover = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !id) id = requestAnimationFrame(paso);
    });
    io.observe(el);
    addEventListener("pointermove", mover, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      io.disconnect();
      removeEventListener("pointermove", mover);
    };
  }, []);
  return (
    <Tag ref={ref} className={`capas ${className}`}>
      {children}
    </Tag>
  );
}
