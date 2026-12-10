import type { NextConfig } from "next";

// cacheComponents is OFF on purpose. Next 16 enables it in new projects, but with it
// on, the `export const revalidate` / `dynamicParams` route segment config is removed.
// The assignment (SSG + time-based revalidation, generateStaticParams for the status
// page) and the course material use that model, documented in
// node_modules/next/dist/docs/app/guides/caching-without-cache-components.md
const nextConfig: NextConfig = {};

export default nextConfig;
