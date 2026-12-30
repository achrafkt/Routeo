/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Les consignes pour les agents IA sont dans le CLAUDE.md à la racine.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
