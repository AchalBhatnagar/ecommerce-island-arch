/** @type {import('next').NextConfig} */
const nextConfig = {
  // Import Maps are injected via <script type="importmap"> in layout.tsx
  // No webpack module federation — plugin loading is entirely browser-native
  experimental: {
    typedRoutes: true
  }
};

module.exports = nextConfig;
