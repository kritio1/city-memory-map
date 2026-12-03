import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { config } from './config.js';
import { store } from './store.js';
import { canView, isOwner, toPublicStory } from './visibility.js';

const EMOTIONS = new Set(['happy', 'nostalgic', 'regret', 'grateful', 'lonely', 'excited', 'calm']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use('/uploads', express.static(config.uploadDir));

  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, config.uploadDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
        cb(null, `${nanoid(14)}${ext}`);
      },
    }),
    limits: { fileSize: config.maxFileSize, files: config.maxFiles },
    fileFilter: (_req, file, cb) => {
      if (ALLOWED_MIME.has(file.mimetype)) cb(null, true);
      else cb(new Error('仅支持 JPG / PNG / WEBP / GIF 图片'));
    },
  });

  async function optionalAuth(req, _res, next) {
    try {
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
      req.user = null;
      if (token) {
        const db = await store.read();
        req.user = db.users.find((u) => u.token === token) || null;
      }
      next();
    } catch (err) {
      next(err);
    }
  }

  function requireAuth(req, res, next) {
    optionalAuth(req, res, () => {
      if (!req.user) return res.status(401).json({ error: '请先登录后再操作' });
      next();
    });
  }

  // ---------- 认证（演示用轻量会话；生产应替换为 OAuth / JWT + HttpOnly Cookie） ----------
  app.post('/api/auth/login', async (req, res, next) => {
    try {
      const nickname = String(req.body?.nickname || '').trim().slice(0, 24);
      if (!isValidNickname(nickname)) return res.status(400).json({ error: '请输入 1–24 字的昵称' });
      const token = nanoid(24);
      const user = { id: nanoid(12), nickname, token, createdAt: new Date().toISOString() };
      await store.mutate((db) => db.users.push(user));
      res.json({ token, user: { id: user.id, nickname: user.nickname } });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: { id: req.user.id, nickname: req.user.nickname } });
  });

  // ---------- 元数据 ----------
  app.get('/api/meta', async (_req, res, next) => {
    try {
      const db = await store.read();
      const cities = [...new Set(db.stories.map((s) => s.city).filter(Boolean))].sort();
      res.json({ emotions: [...EMOTIONS], cities });
    } catch (err) {
      next(err);
    }
  });

  // ---------- 故事列表（核心：服务端强制可见性过滤） ----------
  app.get('/api/stories', optionalAuth, async (req, res, next) => {
    try {
      const db = await store.read();
      const now = Date.now();
      const { city, emotion, from, to, mine, bounds } = req.query;

      let list = db.stories.filter((s) => canView(s, req.user, now));

      if (city && city !== 'all') list = list.filter((s) => s.city === city);
      if (emotion && emotion !== 'all') list = list.filter((s) => s.emotion === emotion);
      if (from) list = list.filter((s) => s.createdAt >= String(from));
      if (to) list = list.filter((s) => s.createdAt <= String(to));
      if (mine === '1') list = list.filter((s) => isOwner(s, req.user));

      if (bounds) {
        const parts = String(bounds).split(',').map(Number);
        if (parts.length === 4 && parts.every(Number.isFinite)) {
          const [south, north, west, east] = parts;
          list = list.filter((p) => p.lat >= south && p.lat <= north && p.lng >= west && p.lng <= east);
        }
      }

      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      res.json({
        total: list.length,
        stories: list.map((s) => toPublicStory(s, db.users, req.user, now)),
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/stories/:id', optionalAuth, async (req, res, next) => {
    try {
      const db = await store.read();
      const story = db.stories.find((s) => s.id === req.params.id);
      if (!story || !canView(story, req.user)) return res.status(404).json({ error: '故事不存在或尚未公开' });
      res.json({ story: toPublicStory(story, db.users, req.user) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/stories', requireAuth, upload.array('photos', config.maxFiles), async (req, res, next) => {
    try {
      const body = req.body || {};
      const content = String(body.content || '').trim();
      const lng = Number(body.lng);
      const lat = Number(body.lat);
      if (!content || content.length > 2000) return res.status(400).json({ error: '故事正文需为 1–2000 字' });
      if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) {
        return res.status(400).json({ error: '地点坐标无效' });
      }
      if (!EMOTIONS.has(body.emotion)) return res.status(400).json({ error: '情绪标签无效' });

      let revealAt = null;
      if (body.revealAt) {
        const t = new Date(body.revealAt).getTime();
        if (!Number.isFinite(t) || t <= Date.now()) return res.status(400).json({ error: '公开时间必须晚于当前时间' });
        revealAt = new Date(t).toISOString();
      }

      const now = new Date().toISOString();
      const story = {
        id: nanoid(14),
        authorId: req.user.id,
        title: String(body.title || '').trim().slice(0, 60),
        content,
        emotion: body.emotion,
        lng,
        lat,
        city: String(body.city || '').trim().slice(0, 40),
        address: String(body.address || '').trim().slice(0, 120),
        photos: (req.files || []).map((f) => ({ id: nanoid(10), url: `/uploads/${f.filename}` })),
        isAnonymous: body.isAnonymous === 'true' || body.isAnonymous === true,
        revealAt,
        createdAt: now,
        updatedAt: now,
      };

      await store.mutate((db) => db.stories.push(story));
      const db = await store.read();
      res.status(201).json({ story: toPublicStory(story, db.users, req.user) });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/stories/:id', requireAuth, async (req, res, next) => {
    try {
      const removed = await store.mutate((db) => {
        const index = db.stories.findIndex((s) => s.id === req.params.id);
        if (index < 0) return null;
        if (!isOwner(db.stories[index], req.user)) return false;
        db.stories.splice(index, 1);
        return true;
      });
      if (removed === null) return res.status(404).json({ error: '故事不存在' });
      if (removed === false) return res.status(403).json({ error: '只能删除自己的故事' });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // ---------- 生产：同端口托管前端构建产物 + SPA fallback ----------
  if (fs.existsSync(config.staticDir)) {
    app.use(express.static(config.staticDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
      res.sendFile(path.join(config.staticDir, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    const badRequest = err instanceof multer.MulterError || err.message?.includes('仅支持');
    if (badRequest) return res.status(400).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: '服务器内部错误' });
  });

  return app;
}

function isValidNickname(value) {
  return value.length >= 1 && value.length <= 24;
}
