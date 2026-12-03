# 架构设计：数据模型、接口、交互与隐私边界

## 1. 核心数据模型

### 1.1 Story（故事）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 唯一标识 |
| `authorId` | string | 作者 ID（**永不出现在匿名故事对外的响应中**） |
| `title` | string | 标题，选填 |
| `content` | string | 正文，1–2000 字 |
| `emotion` | enum | `happy` / `nostalgic` / `regret` / `grateful` / `lonely` / `excited` / `calm` |
| `lng` / `lat` | number | GCJ-02 坐标 |
| `city` / `address` | string | 城市与地点描述 |
| `photos` | array | `[{ id, url }]`，最多 4 张 |
| `isAnonymous` | boolean | 匿名发布开关 |
| `revealAt` | string \| null | 时间胶囊公开时间（ISO 8601）；`null` 表示立即公开 |
| `createdAt` / `updatedAt` | string | ISO 8601 |

### 1.2 User（用户）

演示阶段仅存 `id` / `nickname` / `token` / `createdAt`。生产环境应替换为 OAuth 用户 + JWT 会话，见 `PRODUCTION.md`。

### 1.3 生产数据库建模

**MongoDB（推荐，GeoJSON 原生支持）**

```js
// stories
{
  _id: ObjectId,
  authorId: ObjectId,
  title: String,
  content: String,
  emotion: { type: String, enum: ['happy','nostalgic','regret','grateful','lonely','excited','calm'] },
  location: {
    type: 'Point',
    coordinates: [lng, lat], // GeoJSON 顺序：经度在前
    city: String,
    address: String
  },
  photos: [{ url: String, objectKey: String }],
  isAnonymous: Boolean,
  revealAt: Date | null,
  createdAt: Date,
  updatedAt: Date
}

db.stories.createIndex({ location: '2dsphere' });
db.stories.createIndex({ 'location.city': 1, emotion: 1, createdAt: -1 });
db.stories.createIndex({ authorId: 1, revealAt: 1 });
db.stories.createIndex({ revealAt: 1 }); // 到期扫描
```

**PostgreSQL + PostGIS（强空间查询场景）**

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE stories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id     UUID NOT NULL REFERENCES users(id),
  title         TEXT,
  content       TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  emotion       TEXT NOT NULL CHECK (emotion IN ('happy','nostalgic','regret','grateful','lonely','excited','calm')),
  geom          GEOGRAPHY(POINT, 4326) NOT NULL,
  city          TEXT,
  address       TEXT,
  photos        JSONB NOT NULL DEFAULT '[]',
  is_anonymous  BOOLEAN NOT NULL DEFAULT false,
  reveal_at     TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX stories_geom_idx ON stories USING GIST (geom);
CREATE INDEX stories_filter_idx ON stories (city, emotion, created_at DESC);
CREATE INDEX stories_reveal_idx ON stories (reveal_at) WHERE reveal_at IS NOT NULL;
```

> 坐标系统一为 GCJ-02。PostGIS 的 SRID 4326 在语义上是 WGS84，这里仅作为经纬度容器使用；只要写入与地图渲染保持同一坐标系即可，不要混用。

---

## 2. 主要接口

| 方法 | 路径 | 请求 | 响应 |
|---|---|---|---|
| POST | `/api/auth/login` | `{ nickname }` | `{ token, user }` |
| GET | `/api/auth/me` | Header `Authorization: Bearer <token>` | `{ user }` |
| GET | `/api/meta` | — | `{ emotions, cities }` |
| GET | `/api/stories` | `city`, `emotion`, `from`, `to`, `bounds=s,n,w,e`, `mine=1` | `{ total, stories[] }` |
| GET | `/api/stories/:id` | — | `{ story }` 或 404 |
| POST | `/api/stories` | multipart：`content`, `emotion`, `lng`, `lat`, `city`, `address`, `isAnonymous`, `revealAt`, `photos[]` | `{ story }` |
| DELETE | `/api/stories/:id` | — | `{ ok: true }` 或 403 |

**故事响应样例（匿名 + 未到期胶囊，作者视角）**

```json
{
  "id": "bSXY4OCts4Xx33",
  "content": "三年后再见",
  "emotion": "nostalgic",
  "location": { "lng": 121.474, "lat": 31.231, "city": "上海", "address": "" },
  "isAnonymous": true,
  "isCapsule": true,
  "revealAt": "2029-12-03T...",
  "revealed": false,
  "isMine": true,
  "author": { "id": "...", "nickname": "..." },
  "authorName": "..."
}
```

非作者视角下，同一条未到期胶囊**根本不会出现**在列表中；到期后 `author` 变为 `null`（若匿名）、`authorName` 变为 `"匿名旅人"`。

**服务端校验**：正文 1–2000 字；坐标范围合法；情绪枚举白名单；`revealAt` 必须晚于服务端当前时间；图片 MIME 白名单（JPG/PNG/WEBP/GIF）、单张 ≤ 5MB、最多 4 张。

---

## 3. 页面交互流程

1. **进入** → 地图居中上海，左侧展示全部故事；印记视图按情绪渲染六边形印章标记。
2. **筛选** → 切换城市下拉 / 情绪 chips / 时间线 → 重新请求 `/api/stories`；地图标记与列表同步更新。热力视图用半透明情绪色圆叠加呈现密度，聚合视图用 `TMap.MarkerCluster` 合并邻近点。
3. **创建** → 点击地图任意位置 → 打开创建面板（预填经纬度）→ 填写文字 / 选情绪 / 上传照片 / 填城市地点 → 选择署名或匿名 → 选择是否封存 → 提交。成功后新印章立即出现在地图上，并选中显示详情。
4. **浏览详情** → 点击地图印章或列表卡片 → 右侧详情浮层显示全文、照片、作者署名与胶囊倒计时；再次点击取消选中。
5. **我的记忆** → 切换到「我的记忆」页签 → 只显示自己的故事，封存中的胶囊标注倒计时，可删除。
6. **登录** → 顶栏输入昵称即时创建演示会话；未登录时创建故事会提示先取名字。

---

## 4. 隐私与时间公开边界

### 4.1 服务端判定（唯一可信来源）

```js
function canView(story, user, now = Date.now()) {
  if (user && story.authorId === user.id) return true;      // 作者永远可见
  if (!story.revealAt) return true;                          // 普通故事公开
  return new Date(story.revealAt).getTime() <= now;          // 到期才公开
}

function toPublicStory(story, users, viewer) {
  const hideAuthor = story.isAnonymous && !(viewer && story.authorId === viewer.id);
  // hideAuthor 时：author = null，authorName = '匿名旅人'
  // 且不输出 authorId 字段
}
```

三条防线：

- **列表接口**先 `filter(canView)` 再序列化，未到期胶囊从未进入响应。
- **详情接口**对不可见 ID 返回 404，而不是 403 —— 不向外部暴露"这条秘密存在"。
- **序列化层**统一脱敏，前端拿不到任何不该拿到的字段；前端不承担隐私判断职责。

### 4.2 边界情况

| 情况 | 处理 |
|---|---|
| 客户端改系统时间 | 时间判定只走服务端 `Date.now()` |
| 客户端伪造 `authorId` / `isMine` | 身份只来自 token；这些字段仅作为输出，不作为输入 |
| 胶囊到期 | 查询时实时判定，无需定时任务；如需到期推送可另加定时扫描 `revealAt` 索引 |
| 时区 | 全链路 ISO 8601（UTC），展示层按本地时区格式化 |
| 删除故事 | 演示版物理删除；生产应同时清理对象存储图片（建议用引用计数或延迟删除） |
| 图片隐私 | 演示版本地静态可访问；生产必须用带鉴权的私有 Bucket + 签名 URL |
| 坐标精度 | 前端提交保留 4–6 位小数即可；避免暴露精确住址时可在创建面板做网格化降精度 |
| 内容安全 | 生产需接入文本与图片内容审核，并支持举报下架 |
| 枚举遍历 | 未到期胶囊返回 404，与"不存在"一致；接口应配速率限制 |

---

## 5. 前端设计说明

- **调性**：Editorial / 旧地图手账。暖纸底 `#f3ede1` 为主色，墨色 `#26221d` 为正文，朱砂 `#b8402e` 仅用于关键动作。
- **字体**：展示字 Playfair Display（衬线大标题），中文正文 Noto Serif SC，行高 1.72。
- **记忆点**：六边形"火漆印章"式情绪标记 —— 不同情绪对应不同大地色，地图上形成一片可辨认的印记。
- **氛围**：SVG 噪点颗粒层、发丝规则线、三级阴影；入场序列错峰 80ms；全部动效在 `prefers-reduced-motion: reduce` 下关闭。
- **可访问性**：正文对比度 ≥ 4.5:1，交互目标 ≥ 44px，`:focus-visible` 可见描边，列表项支持键盘 Enter/Space 打开。
