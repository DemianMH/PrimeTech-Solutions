# PrimeTech Solutions

Sitio público, Prime Design y panel interno de [primetechsolutionsmx.org](https://primetechsolutionsmx.org).

Next.js 16 (App Router) · React 19 · TypeScript · Supabase · Netlify

## Empezar

```bash
npm install
npm run dev
```

Variables de entorno (en `.env.local` y en Netlify, nunca en el repositorio): las que lee `src/lib/supabase.ts` y las rutas de `src/app/api`.

## Dónde está cada cosa

| Carpeta | Qué contiene |
| --- | --- |
| `src/app/page.tsx`, `servicios`, `nosotros`, `contacto` | Sitio principal. Estilos en `src/app/marca.css` |
| `src/app/portafolio` y `src/components/game` | Portafolio y videojuego |
| `src/app/prime-design` | Diseño e impresión |
| `src/app/panel` | Panel interno: clientes, tickets, contabilidad, marketing |
| `src/app/soporte/[token]` | Portal de cada cliente |
| `src/lib/site.ts` | Servicios, textos y datos de contacto |
| `supabase/` | Esquema y actualizaciones de la base de datos |

## Publicar

1. Si hay una actualización nueva en `supabase/`, ejecutarla primero en el SQL Editor.
2. Subir los cambios a `main`; Netlify publica solo.

Antes de subir: `npx tsc --noEmit && npm run lint && npm run build`.
