import type { NextConfig } from 'next';

const config: NextConfig = {
  // kuromoji đọc từ điển bằng fs: để nguyên ngoài bundle và mang theo thư mục dict khi deploy.
  serverExternalPackages: ['kuromoji'],
  outputFileTracingIncludes: { '/api/sentence': ['./node_modules/kuromoji/dict/**'] },
};

export default config;
