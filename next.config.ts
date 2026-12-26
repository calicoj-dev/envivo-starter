import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Los archivos SQL se muestran dentro de la app, así que deben viajar con el despliegue.
  outputFileTracingIncludes: { "/**": ["./supabase/sql/**/*"] },
  // La carpeta de este proyecto, aunque haya otros proyectos cerca.
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
