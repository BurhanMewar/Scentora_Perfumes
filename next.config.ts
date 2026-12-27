import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Admin uploads (Cloudinary) and imported catalogue images (stardustperfume.com).
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "stardustperfume.com" },
      { protocol: "https", hostname: "www.stardustperfume.com" },
    ],
  },
};

export default nextConfig;
