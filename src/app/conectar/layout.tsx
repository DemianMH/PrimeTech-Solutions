import type { ReactNode } from "react";
import "./conectar.css";

export const metadata = {
  title: "Conectar tus cuentas",
  robots: { index: false, follow: false },
};

export default function ConectarLayout({ children }: { children: ReactNode }) {
  return <div className="cx">{children}</div>;
}
