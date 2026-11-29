import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.144.1",
    "192.168.137.1",
    "172.20.1.10",
    "192.168.1.21",
  ],
};

export default nextConfig;
