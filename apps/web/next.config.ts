import type { NextConfig } from "next";
import { resolve } from "node:path";

const nextConfig: NextConfig = {
  transpilePackages: ["@amortizacion/motor-amortizacion", "@amortizacion/contratos"],
  outputFileTracingRoot: resolve(process.cwd(), "../.."),
};

export default nextConfig;
