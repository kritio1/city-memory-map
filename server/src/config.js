import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT || 4000),
  dataFile: process.env.DATA_FILE || path.resolve(here, '../data/db.json'),
  uploadDir: process.env.UPLOAD_DIR || path.resolve(here, '../uploads'),
  // 生产部署：前端构建产物由 Express 同端口托管（开发时该目录不存在）
  staticDir: path.resolve(here, '../public'),
  maxFileSize: 5 * 1024 * 1024, // 单张 5MB
  maxFiles: 4,
};
