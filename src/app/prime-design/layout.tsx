import type { ReactNode } from "react";
import "./diseno.css";

export default function DesignLayout({ children }: { children: ReactNode }) {
  return <div className="sitio pd">{children}</div>;
}
