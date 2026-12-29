/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // The HTML pages are read from public/ at request time; make sure they are
  // bundled with the serverless functions on Vercel.
  outputFileTracingIncludes: {
    "/": ["./public/index.html"],
    "/admin": ["./public/admin.html"],
  },
};

export default nextConfig;
