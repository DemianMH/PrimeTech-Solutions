import Link from "next/link";
import { Cubos, Demi, Hex } from "@/components/site/Marca";

export default function NotFound() {
  return (
    <div className="m">
      <section className="m-hero">
        <Cubos />
        <div className="m-in m-page dos">
          <div>
            <h1>Esta página no existe.</h1>
            <p>Puede que el enlace esté mal escrito o que la hayamos movido.</p>
            <Link href="/" className="m-btn">
              Ir al inicio
            </Link>
          </div>
          <div className="m-busto">
            <Hex />
            <Demi pose="explica" />
          </div>
        </div>
      </section>
    </div>
  );
}
