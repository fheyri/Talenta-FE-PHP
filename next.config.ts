import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.1.28",
    "192.168.100.15",
    "192.168.144.1",
    "192.168.137.1",
    "172.20.1.10",
    "172.20.3.253",
    "192.168.1.21",
  ],
};

export default nextConfig;
