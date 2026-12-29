/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return {
      // Serve the static HTML pages directly (same content the route handlers
      // serve; the pages contain no {{ORIGIN}} placeholders).
      beforeFiles: [
        { source: "/", destination: "/index.html" },
        { source: "/admin", destination: "/admin.html" },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/admin",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/admin.html",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
