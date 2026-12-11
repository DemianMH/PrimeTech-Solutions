/** @type {import('next').NextConfig} */
const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];
// El portal lleva su clave en la dirección: nunca debe salir en el «referer» ni guardarse o indexarse.
const priv = [
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig = {
  poweredByHeader: false,
  agentRules: false,
  async redirects() {
    return [{ source: "/portafolio", has: [{ type: "query", key: "vista", value: "juego" }], destination: "/portafolio/juego", permanent: true }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: security },
      { source: "/soporte/:path*", headers: priv },
      { source: "/panel/:path*", headers: priv },
    ];
  },
};

module.exports = nextConfig;
