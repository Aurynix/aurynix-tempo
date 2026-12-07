import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // /learn went from 10 lessons to 5: send old lesson links to the lesson that now covers them.
  async redirects() {
    const moved: [number, number][] = [[6, 3], [7, 4], [8, 3], [9, 5], [10, 5]];
    return moved.flatMap(([from, to]) => [
      { source: `/learn/${from}`, destination: `/learn/${to}`, permanent: false },
      { source: `/ar/learn/${from}`, destination: `/ar/learn/${to}`, permanent: false },
    ]);
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
