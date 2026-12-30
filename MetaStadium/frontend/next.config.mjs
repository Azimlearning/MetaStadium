/** @type {import('next').NextConfig} */
const nextConfig = {
  // Every page is worked out at build time or in the browser, so the site is
  // plain files: no server to pay for, scale or patch. See Docs/ARCHITECTURE.md §2.1.
  // Only for builds: with it on, the Next 14 dev server rejects every venue page.
  output: process.env.NODE_ENV === 'production' ? 'export' : undefined,
  reactStrictMode: true,
  // @metastadium/geometry is plain TypeScript in the workspace, built by Next.
  transpilePackages: ['@metastadium/geometry'],
  webpack: (config) => {
    // Its relative imports end in ".js", as Node ESM wants, but the files are .ts.
    config.resolve.extensionAlias = { '.js': ['.ts', '.tsx', '.js'] };
    return config;
  },
};

export default nextConfig;
