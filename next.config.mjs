import withPWAInit from "next-pwa";

// PWA desligada em dev senão o service worker fica cacheando e atrapalha o hot reload
const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

export default withPWA(nextConfig);
