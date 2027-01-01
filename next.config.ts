import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Screens hold no data of their own, so one fetched an hour ago is still right. The default is
  // five minutes, after which taps wait for the server again.
  experimental: { staleTimes: { static: 3600 } },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" },
    ],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
