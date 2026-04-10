import type { NextConfig } from "next";

const gatewayUpstream = (
  process.env.API_GATEWAY_BACKEND_URL ?? "http://127.0.0.1:8070"
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  
  output: "standalone",
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
        pathname: "/**",
      },
    ],
  },
  env: {
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ??
      process.env.STRIPE_PUBLISHABLE_KEY ??
      "",
  },
  
  async rewrites() {
    return [
      {
        source: "/api/gateway/:path*",
        destination: `${gatewayUpstream}/:path*`,
      },
    ];
  },
};

export default nextConfig;
