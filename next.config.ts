import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 禁用开发模式下的动态 API 警告
  logging: {
    level: 'error',
  },
  // 实验性配置
  experimental: {
    // 如果需要可以在这里添加其他实验性功能
  },
};

export default nextConfig;
