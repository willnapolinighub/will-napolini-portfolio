const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development'
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Comment out for microservice mode (enables API routes)
  // output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  },
  basePath: ''
};

module.exports = withPWA(nextConfig);
