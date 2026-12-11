import type { Metadata } from "next";
import { PortfolioGame } from "@/components/game/PortfolioGame";
import { showcaseProjects } from "@/lib/showcase";
import "./juego.css";

export const metadata: Metadata = {
  title: "El videojuego del portafolio",
  description: "Recorre caminando los proyectos de PrimeTech Solutions, entra a cada galería y encuentra el arcade escondido.",
  alternates: { canonical: "/portafolio/juego" },
};

export default function GamePage() {
  return (
    <section id="juego" className="ch ch-game juego-pagina">
      <header className="game-title">
        <h1>Camina por el portafolio</h1>
        <p>
          Elige personaje, acércate a un cuadro y presiona <kbd>E</kbd>. Hay un arcade escondido con premios.
        </p>
      </header>
      <PortfolioGame projects={showcaseProjects} />
    </section>
  );
}
