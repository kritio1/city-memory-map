import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * 生产构建：把开发期的 WorkBuddy 本地地图代理替换为自有 Key 占位符。
 * 合规要求：公网部署不得内嵌真实密钥，必须由站点所有者申请并配置域名白名单。
 */
function mapKeyForProduction() {
  return {
    name: 'map-key-for-production',
    apply: 'build',
    transformIndexHtml(html) {
      // 从环境变量读取自有 Key，避免明文写入源码仓库；缺失时保留合规占位符
      const tmapKey = process.env.VITE_TMAP_KEY || '请到腾讯位置服务开放平台申请自己的key并替换此占位符';
      return html
        .replace(/<script type="text\/javascript">\s*window\._TMapSecurityConfig[\s\S]*?<\/script>\s*/, '')
        .replace(
          /<script src="https:\/\/map\.qq\.com\/api\/gljs\?v=1\.exp"><\/script>/,
          `<script src="https://map.qq.com/api/gljs?v=1.exp&key=${tmapKey}"></script>`
        );
    },
  };
}

export default defineConfig({
  plugins: [react(), mapKeyForProduction()],
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:4000',
      '/uploads': 'http://127.0.0.1:4000',
    },
  },
});
