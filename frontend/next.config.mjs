/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // payment attachments can be up to 5 MB (the default limit is 1 MB); the extra room is form overhead
      bodySizeLimit: "6mb",
    },
  },
  turbopack: {
    // the frontend is its own project; don't look at the backend's lockfile one folder up
    root: import.meta.dirname,
  },
};

export default nextConfig;
