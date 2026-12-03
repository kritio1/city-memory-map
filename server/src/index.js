import fs from 'node:fs/promises';
import { config } from './config.js';
import { createApp } from './app.js';

await fs.mkdir(config.uploadDir, { recursive: true });

const app = createApp();
app.listen(config.port, () => {
  console.log(`城市记忆地图 API 已启动: http://localhost:${config.port}`);
});
