import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@amortizacion/motor-amortizacion", "@amortizacion/contratos"]
};

export default nextConfig;
