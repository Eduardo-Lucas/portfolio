import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Blog pages read src/content/blog at runtime when they revalidate (see
  // `revalidate` in the blog routes), so the markdown must ship with them.
  outputFileTracingIncludes: {
    "/**": ["./src/content/blog/**/*"],
  },
};

export default nextConfig;
