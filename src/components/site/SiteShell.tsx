"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Palette, X } from "lucide-react";
import { FaWhatsapp, FaYoutube } from "react-icons/fa";
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { navItems, services, siteConfig } from "@/lib/site";
import { whatsappUrl } from "@/components/site/Marca";
import { designBrand, designNav } from "@/lib/prime-design";
import { FloatingNav } from "@/components/experience/FloatingNav";

/** Rutas del sistema de tickets: no llevan el menú, pie ni botón flotante del sitio. */
const isAppRoute = (p: string | null) => Boolean(p && (p.startsWith("/panel") || p.startsWith("/soporte")));

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  if (isAppRoute(pathname)) return null;
  const isDesign = pathname?.startsWith("/prime-design");

  if (isDesign) {
    return <DesignHeader open={open} setOpen={setOpen} pathname={pathname || ""} />;
  }

  // El portafolio es una experiencia a pantalla completa: conserva su navegación flotante.
  const full = pathname?.startsWith("/portafolio");
  return (
    <>
      <PullCord href="/prime-design" label="Ir a Prime Design, diseño e impresión" variant="tech" />
      {full ? <FloatingNav /> : <TechHeader open={open} setOpen={setOpen} pathname={pathname || "/"} />}
    </>
  );
}

type HeaderProps = { open: boolean; setOpen: Dispatch<SetStateAction<boolean>>; pathname: string };

function TechHeader({ open, setOpen, pathname }: HeaderProps) {
  useEffect(() => setOpen(false), [pathname, setOpen]);
  const current = (href: string) => (pathname === href || pathname.startsWith(href + "/") ? "page" : undefined);
  return (
    <header className="m-header">
      <div className="m-in">
        <Link href="/" className="m-logo" aria-label="PrimeTech Solutions, inicio">
          <Image src="/logo-white.png" width={34} height={34} alt="" priority />
          PrimeTech
        </Link>
        <nav className="m-nav" aria-label="Principal">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} aria-current={current(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>
        <a className="m-btn" href={whatsappUrl("Hola PrimeTech, quiero cotizar un proyecto.")} target="_blank" rel="noreferrer">
          Cotizar
        </a>
        <button className="m-burger" type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu-movil" aria-label={open ? "Cerrar menú" : "Abrir menú"}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
      {open && (
        <nav className="m-drop" id="menu-movil" aria-label="Menú">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} aria-current={current(item.href)} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link href="/prime-design" onClick={() => setOpen(false)}>
            Diseño e impresión
          </Link>
        </nav>
      )}
    </header>
  );
}

function DesignHeader({
  open,
  setOpen,
  pathname,
}: {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  pathname: string;
}) {
  const whatsappHref = `https://wa.me/${designBrand.whatsapp}?text=${encodeURIComponent(
    "Hola Prime Design, quiero una cotización de diseño o impresión."
  )}`;

  return (
    <>
      <PullCord href="/" label="Volver a PrimeTech" variant="design" />
      <header className="design-header">
        <Link href="/prime-design" className="design-brand" aria-label="Prime Design inicio">
          <span className="design-brand-mark"><Palette size={22} /></span>
          <span>
            <strong>Prime</strong>
            <small>Design</small>
          </span>
        </Link>
        <nav className="design-nav" aria-label="Navegación Prime Design">
          {designNav.map((item) => (
            <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""}>
              {item.label}
            </Link>
          ))}
        </nav>
        <a className="design-quote" href={whatsappHref} target="_blank" rel="noreferrer">
          <FaWhatsapp size={19} /> Cotizar
        </a>
        <button className="mobile-menu-button design-mobile-button" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? "Cerrar menú" : "Abrir menú"}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        {open && (
          <div className="mobile-menu design-mobile-menu">
            {designNav.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            ))}
            <Link href="/" onClick={() => setOpen(false)}>
              PrimeTech
            </Link>
            <a href={whatsappHref} target="_blank" rel="noreferrer" className="mobile-whatsapp-link">
              <FaWhatsapp size={18} /> WhatsApp
            </a>
          </div>
        )}
      </header>
    </>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  if (isAppRoute(pathname)) return null;
  if (pathname?.startsWith("/prime-design")) {
    return (
      <footer className="design-footer">
        <div>
          <strong>Prime Design</strong>
          <p>Diseño, impresiones, marca y marketing visual para que tu negocio se vea listo para vender.</p>
        </div>
        <div className="footer-links">
          {designNav.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
          <Link href="/aviso-de-privacidad">Aviso de privacidad</Link>
        </div>
      </footer>
    );
  }

  const main = ["sitios-web", "chatbots-agentes-ia", "automatizaciones", "venta-equipos", "reparacion-equipo"];
  return (
    <footer className="m-footer">
      <div className="m-in">
        <div>
          <span className="m-logo">
            <Image src="/logo-white.png" width={34} height={34} alt="" />
            PrimeTech Solutions
          </span>
          <p>Sitios web, chatbots con IA y automatizaciones para negocios. Hechos en Guadalajara.</p>
        </div>
        <nav aria-label="Servicios">
          <h2>Servicios</h2>
          {main.map((slug) => (
            <Link key={slug} href={`/servicios/${slug}`}>
              {services.find((s) => s.slug === slug)!.shortTitle}
            </Link>
          ))}
        </nav>
        <nav aria-label="PrimeTech">
          <h2>PrimeTech</h2>
          <Link href="/portafolio">Portafolio</Link>
          <Link href="/nosotros">Nosotros</Link>
          <Link href="/prime-design">Prime Design</Link>
        </nav>
        <nav aria-label="Contacto">
          <h2>Contacto</h2>
          <a href={whatsappUrl("Hola PrimeTech, quiero información.")} target="_blank" rel="noreferrer">
            <FaWhatsapp size={18} /> WhatsApp
          </a>
          <a href={`mailto:${siteConfig.email}`}>Correo</a>
          <a href={siteConfig.youtube} target="_blank" rel="noreferrer">
            <FaYoutube size={18} /> YouTube
          </a>
        </nav>
      </div>
      <div className="m-in">
        <span>© {new Date().getFullYear()} {siteConfig.name}</span>
        <Link href="/aviso-de-privacidad">Aviso de privacidad</Link>
      </div>
    </footer>
  );
}

export function WhatsAppFloat() {
  const pathname = usePathname();
  const [down, setDown] = useState(false);
  // Aparece al bajar: arriba ya está el botón de cotizar y no debe taparlo.
  useEffect(() => {
    const onScroll = () => setDown(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);
  if (isAppRoute(pathname) || pathname === "/contacto") return null;
  const isDesign = pathname?.startsWith("/prime-design");
  const message = isDesign ? "Hola Prime Design, quiero una cotización." : "Hola PrimeTech, quiero información.";
  return (
    <a
      className={`whatsapp-float ${down ? "" : "oculto"}`}
      tabIndex={down ? undefined : -1}
      href={`https://wa.me/${siteConfig.phone}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Contactar por WhatsApp"
    >
      <FaWhatsapp size={28} />
    </a>
  );
}

function PullCord({ href, label, variant }: { href: string; label: string; variant: "tech" | "design" }) {
  return (
    <Link href={href} className={`pull-cord pull-cord-${variant}`} aria-label={label}>
      <span className="cord-string" aria-hidden="true" />
      <span className="cord-knot" aria-hidden="true" />
      <span className="cord-bob" aria-hidden="true" />
      <span className="cord-hint" aria-hidden="true">
        {variant === "tech" ? "Cambiar a diseño" : "Cambiar a tech"} <ArrowRight size={14} />
      </span>
    </Link>
  );
}
