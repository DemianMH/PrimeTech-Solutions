"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Lema, tinta } from "@/components/site/Piezas";
import { aviso, diaDeHoy, equipos, fechaDe, puestos, seleccion, type Equipo, type Puesto } from "@/lib/tienda";

/** El servidor manda el día con que armó la página; si el visitante ya está en otro, se corrige solo. */
function useDia(inicial: number) {
  const [dia, setDia] = useState(inicial);
  useEffect(() => {
    const ver = () => setDia(diaDeHoy());
    ver();
    const id = setInterval(ver, 60000);
    return () => clearInterval(id);
  }, []);
  return dia;
}

export function Foto({ e, sizes, priority }: { e: Equipo; sizes: string; priority?: boolean }) {
  return <Image src={`/equipo/${e.slug}.webp`} alt={`Ilustración 3D: ${e.nombre}`} width={900} height={900} sizes={sizes} priority={priority} />;
}

export function BotonPrecio({ e, tono = "tinta", children = "Ver precio de hoy" }: { e: Equipo; tono?: string; children?: string }) {
  return (
    <a className={`boton ${tono}`} href={e.enlace} target="_blank" rel="sponsored nofollow noopener" aria-label={`${children}: ${e.nombre} en Mercado Libre`}>
      {children} <ArrowUpRight size={20} aria-hidden="true" />
    </a>
  );
}

/** Portada de la tienda: el equipo que toca hoy. */
export function PortadaTienda({ dia: inicial }: { dia: number }) {
  const dia = useDia(inicial);
  const [e] = seleccion(dia);
  return (
    <section className="tv-portada" style={tinta({ "--c": puestos[e.puesto].color })}>
      <div className="dentro">
        <div className="copia">
          <h1>
            <Lema>Equipo que sí le conviene a tu negocio.</Lema>
          </h1>
          <div className="tv-hoy">
            <p className="tv-fecha">Recomendación del {fechaDe(dia)}</p>
            <h2>
              <Link href={`/tienda/${e.slug}`}>{e.corto}</Link>
            </h2>
            <p>{e.porque}</p>
          </div>
          <div className="botones">
            <BotonPrecio e={e} />
            <Link href={`/tienda/${e.slug}`} className="boton blanco">
              ¿Me conviene?
            </Link>
          </div>
          <p className="tv-aviso">{aviso}</p>
        </div>
        <Link href={`/tienda/${e.slug}`} className="tv-pieza" key={e.slug} tabIndex={-1} aria-hidden="true">
          <Foto e={e} sizes="(max-width: 980px) 88vw, 46vw" priority />
        </Link>
      </div>
    </section>
  );
}

/** Los otros seis del día. */
export function TambienHoy({ dia: inicial }: { dia: number }) {
  const dia = useDia(inicial);
  return (
    <ul className="tv-mosaico">
      {seleccion(dia)
        .slice(1)
        .map((e) => (
          <li key={e.slug} style={tinta({ "--c": puestos[e.puesto].color })}>
            <Foto e={e} sizes="(max-width: 760px) 92vw, 40vw" />
            <div>
              <h3>
                <Link href={`/tienda/${e.slug}`}>{e.corto}</Link>
              </h3>
              <p>{e.porque}</p>
            </div>
            <BotonPrecio e={e} tono="blanco" />
          </li>
        ))}
    </ul>
  );
}

/** Franja de la página principal. */
export function EquipoDeHoy({ dia: inicial }: { dia: number }) {
  const dia = useDia(inicial);
  const [e, ...resto] = seleccion(dia);
  return (
    <section className="tv-casa" id="tienda" style={tinta({ "--c": puestos[e.puesto].color })}>
      <div className="dentro">
        <div className="tv-frente">
          <div className="copia">
            <h2>El equipo de hoy</h2>
            <p className="tv-fecha">{fechaDe(dia)}</p>
            <h3>
              <Link href={`/tienda/${e.slug}`}>{e.corto}</Link>
            </h3>
            <p>{e.porque}</p>
            <div className="botones">
              <BotonPrecio e={e} />
            </div>
          </div>
          <Link href={`/tienda/${e.slug}`} className="tv-pieza" tabIndex={-1} aria-hidden="true">
            <Foto e={e} sizes="(max-width: 980px) 88vw, 44vw" />
          </Link>
        </div>
        <ul className="tv-fila">
          {resto.slice(0, 3).map((x) => (
            <li key={x.slug}>
              <Link href={`/tienda/${x.slug}`}>
                <Foto e={x} sizes="(max-width: 760px) 30vw, 14vw" />
                <span>{x.corto}</span>
              </Link>
            </li>
          ))}
          <li className="mas">
            <Link href="/tienda">
              <span>Ver toda la tienda</span>
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </li>
        </ul>
        <p className="tv-aviso">{aviso}</p>
      </div>
    </section>
  );
}

/** Los 24, con filtro por puesto. Sin JavaScript se ven todos. */
export function Catalogo() {
  const [filtro, setFiltro] = useState<Puesto | "todo">("todo");
  const lista = useMemo(() => equipos.filter((e) => filtro === "todo" || e.puesto === filtro), [filtro]);
  return (
    <>
      <div className="tv-filtro" role="group" aria-label="Filtrar equipo">
        {(["todo", ...Object.keys(puestos)] as (Puesto | "todo")[]).map((p) => (
          <button key={p} type="button" aria-pressed={filtro === p} onClick={() => setFiltro(p)} style={tinta({ "--c": p === "todo" ? "#fff" : puestos[p].color })}>
            {p === "todo" ? "Todo" : puestos[p].nombre}
          </button>
        ))}
      </div>
      <ul className="tv-lista" aria-live="polite">
        {lista.map((e) => (
          <li key={e.slug} style={tinta({ "--c": puestos[e.puesto].color })}>
            <Foto e={e} sizes="(max-width: 760px) 26vw, 150px" />
            <div>
              <h3>
                <Link href={`/tienda/${e.slug}`}>{e.nombre}</Link>
              </h3>
              <p>{e.porque}</p>
            </div>
            <BotonPrecio e={e}>
              Ver precio
            </BotonPrecio>
          </li>
        ))}
      </ul>
    </>
  );
}
