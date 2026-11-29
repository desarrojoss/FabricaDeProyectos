import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // sin la "N" de Next: el modo presentación se le muestra a clientes
  devIndicators: false,
  // hay otro package-lock en la raíz de DesarroJoss: la raíz de esta app es su propia carpeta
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
