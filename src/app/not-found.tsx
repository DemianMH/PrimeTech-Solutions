import Link from "next/link";
import { Figura } from "@/components/escena/Figura";
import { tinta } from "@/components/site/Piezas";

export default function NotFound() {
  return (
    <div className="sitio">
      <section className="cabeza" style={tinta({ "--f": "var(--cielo)" })}>
        <Figura forma="perdido" />
        <div className="dentro">
          <div className="copia">
            <h1>Falta una pieza.</h1>
            <p>Esta página no existe o la movimos de lugar.</p>
            <Link href="/" className="boton azul">
              Ir al inicio
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
