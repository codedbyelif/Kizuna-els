import nextra from "nextra";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "rzaovnuywoiiquidnqhe.supabase.co",
      },
      // Tenor (GIF picker) — GIFs are sent as remote URLs from these hosts.
      { protocol: "https", hostname: "media.tenor.com" },
      { protocol: "https", hostname: "media1.tenor.com" },
      { protocol: "https", hostname: "c.tenor.com" },
    ],
  },
  env: {
    PROJECT_NAME: process.env.PROJECT_NAME,
    PROJECT_REPO: process.env.PROJECT_REPO,
    MONGODB_URI: process.env.MONGODB_URI,
    ENCRYPTION_SECRET: process.env.ENCRYPTION_SECRET,
    ENCRYPTION_SALT: process.env.ENCRYPTION_SALT,
  },
};

const withNextra = nextra({
  theme: "nextra-theme-docs",
  themeConfig: "./theme.config.jsx",
});

export default withNextra(nextConfig);
