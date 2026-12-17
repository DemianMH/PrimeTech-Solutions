"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { FaWhatsapp, FaYoutube } from "react-icons/fa";
import { useEffect, useState } from "react";
import { navItems, services, siteConfig, whatsappUrl } from "@/lib/site";
import { designNav } from "@/lib/prime-design";

/** Rutas del sistema de tickets: no llevan el menú, pie ni botón flotante del sitio. */
const isAppRoute = (p: string | null) => Boolean(p && (p.startsWith("/panel") || p.startsWith("/soporte") || p.startsWith("/conectar")));
const isDesign = (p: string | null) => Boolean(p?.startsWith("/prime-design"));

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const [abierto, setAbierto] = useState(false);
  useEffect(() => setAbierto(false), [pathname]);
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.body.style.overflow = "hidden";
    addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", tecla);
    };
  }, [abierto]);
  if (isAppRoute(pathname)) return null;

  const pd = isDesign(pathname);
  const items = pd ? [...designNav, { label: "PrimeTech", href: "/" }] : navItems;
  const actual = (href: string) => (href !== "/" && (pathname === href || pathname.startsWith(href + "/")) ? "page" : undefined);
  const enlaces = items.map((i) => (
    <Link key={i.href} href={i.href} aria-current={actual(i.href)} onClick={() => setAbierto(false)}>
      {i.label}
    </Link>
  ));
  return (
    <>
      <header className={`barra ${pd ? "pd" : ""}`}>
        <div>
          <Link href={pd ? "/prime-design" : "/"} className="marca" aria-label={pd ? "Prime Design, inicio" : "PrimeTech Solutions, inicio"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pd ? "/marca/prime-design-logo.svg" : "/marca/primetech-logo.svg"} alt="" width={pd ? 94 : 125} height={38} />
          </Link>
          <nav className="linea" aria-label="Principal">
            {enlaces}
          </nav>
          <a className="boton" href={whatsappUrl(pd ? "Hola Prime Design, quiero una cotización de diseño o impresión." : "Hola PrimeTech, quiero cotizar un proyecto.")} target="_blank" rel="noreferrer">
            Cotizar
          </a>
          <button className="abre" type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-controls="telon" aria-label={abierto ? "Cerrar menú" : "Abrir menú"}>
            {abierto ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>
      {abierto && (
        <nav className={`telon ${pd ? "pd" : ""}`} id="telon" aria-label="Menú">
          {enlaces}
        </nav>
      )}
    </>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  if (isAppRoute(pathname)) return null;
  const pd = isDesign(pathname);
  const main = ["sitios-web", "chatbots-agentes-ia", "automatizaciones", "venta-equipos", "reparacion-equipo", "infraestructura", "nube"];
  return (
    <footer className={`pie ${pd ? "pd" : ""}`}>
      <div className="dentro">
        <div className="arriba">
          <div className="logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pd ? "/marca/prime-design-logo-claro.svg" : "/marca/primetech-logo-claro.svg"} alt={pd ? "Prime Design" : "PrimeTech Solutions"} width={pd ? 184 : 244} height={74} loading="lazy" />
          </div>
          <nav aria-label={pd ? "Prime Design" : "Servicios"}>
            {pd
              ? designNav.map((i) => (
                  <Link key={i.href} href={i.href}>
                    {i.label}
                  </Link>
                ))
              : main.map((slug) => (
                  <Link key={slug} href={`/servicios/${slug}`}>
                    {services.find((s) => s.slug === slug)!.shortTitle}
                  </Link>
                ))}
          </nav>
          <nav aria-label="Contacto">
            {pd ? <Link href="/">PrimeTech</Link> : navItems.filter((i) => i.href !== "/servicios").map((i) => <Link key={i.href} href={i.href}>{i.label}</Link>)}
            <a href={whatsappUrl("Hola PrimeTech, quiero información.")} target="_blank" rel="noreferrer">
              <FaWhatsapp size={18} aria-hidden="true" /> WhatsApp
            </a>
            <a href={siteConfig.youtube} target="_blank" rel="noreferrer">
              <FaYoutube size={18} aria-hidden="true" /> YouTube
            </a>
          </nav>
        </div>
        <div className="abajo">
          <span>
            © {new Date().getFullYear()} {siteConfig.name}. Guadalajara, México.
          </span>
          <span className="legales">
            <Link href="/aviso-de-privacidad">Aviso de privacidad</Link>
            <Link href="/privacidad">Política de privacidad</Link>
            <Link href="/terminos">Términos</Link>
            <Link href="/eliminacion-de-datos">Eliminación de datos</Link>
          </span>
        </div>
      </div>
      <span className="gigante" aria-hidden="true">
        {pd ? "primedesign" : "PrimeTech"}
      </span>
    </footer>
  );
}

export function WhatsAppFloat() {
  const pathname = usePathname();
  const [abajo, setAbajo] = useState(false);
  // Aparece al bajar: arriba ya está el botón de cotizar y no debe taparlo.
  useEffect(() => {
    const al = () => setAbajo(scrollY > innerHeight * 0.9 && scrollY + innerHeight < document.documentElement.scrollHeight - innerHeight * 0.6);
    al();
    addEventListener("scroll", al, { passive: true });
    return () => removeEventListener("scroll", al);
  }, [pathname]);
  // En la portada y los juegos taparía el botón de cada proyecto.
  if (isAppRoute(pathname) || pathname === "/" || pathname === "/contacto" || pathname === "/portafolio/juego") return null;
  return (
    <a className={`wa ${abajo ? "" : "oculto"}`} href={whatsappUrl(isDesign(pathname) ? "Hola Prime Design, quiero una cotización." : "Hola PrimeTech, quiero información.")} target="_blank" rel="noreferrer" aria-label="Contactar por WhatsApp">
      <FaWhatsapp size={30} />
    </a>
  );
}
