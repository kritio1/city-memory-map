import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT || 4000),
  dataFile: process.env.DATA_FILE || path.resolve(here, '../data/db.json'),
  uploadDir: process.env.UPLOAD_DIR || path.resolve(here, '../uploads'),
  maxFileSize: 5 * 1024 * 1024, // 单张 5MB
  maxFiles: 4,
};
