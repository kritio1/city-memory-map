# 生产迁移与部署指南

## 1. 从 JSON 存储迁移到数据库

当前 `server/src/store.js` 暴露两个方法：`read()` 与 `mutate(fn)`。这是刻意保留的抽象边界，使业务路由不感知底层存储。

### 1.1 迁移原则

生产环境**不要**继续把整个集合读进内存再写回。应将 `store.js` 替换为数据访问层（DAO），把筛选、分页、可见性过滤下推到数据库查询，只在序列化阶段复用 `visibility.js`。

### 1.2 MongoDB 查询示例

```js
// 列表查询：服务端完成可见性过滤 + 筛选
const now = new Date();
const query = {
  $or: [
    { revealAt: null },
    { revealAt: { $lte: now } },
    ...(user ? [{ authorId: user._id }] : []),
  ],
};
if (city && city !== 'all') query['location.city'] = city;
if (emotion && emotion !== 'all') query.emotion = emotion;
if (from || to) query.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };

const stories = await db.collection('stories')
  .find(query)
  .sort({ createdAt: -1 })
  .limit(200)
  .toArray();
```

空间范围查询（地图视野内点位）：

```js
query.location = {
  $geoWithin: {
    $box: [[west, south], [east, north]], // GeoJSON：经度在前
  },
};
```

聚合与热力分布可用 `$geoNear` 或 `$group` 按城市 / 情绪统计，避免把全部点返回前端。

### 1.3 PostgreSQL + PostGIS 查询示例

```sql
SELECT * FROM stories
WHERE (reveal_at IS NULL OR reveal_at <= now() OR author_id = $1)
  AND ($2 = 'all' OR city = $2)
  AND ($3 = 'all' OR emotion = $3)
  AND geom && ST_MakeEnvelope($4, $5, $6, $7, 4326)
ORDER BY created_at DESC
LIMIT 200;
```

> 注意所有用户提供的查询值必须用参数绑定，不要拼接 SQL。

---

## 2. 图片存储迁移到对象存储

演示版使用 `multer` 写到 `server/uploads` 并通过 `/uploads` 静态暴露。生产应改为对象存储 + 私有 Bucket + 签名 URL。

### 2.1 存储适配器接口

```js
// server/src/storage/index.js（建议新增）
export class Storage {
  async put(buffer, { mimetype, ext }) {
    // 返回 { url, key }
  }
  async delete(key) {
    // 删除对象
  }
  async signedUrl(key, expiresIn = 900) {
    // 返回临时访问 URL
  }
}
```

路由层改动仅两处：

```js
const result = await storage.put(req.file.buffer, {
  mimetype: req.file.mimetype,
  ext: path.extname(req.file.originalname),
});
story.photos.push({ id: nanoid(10), url: result.url, objectKey: result.key });
```

### 2.2 厂商选择

- **七牛云**：对象存储 Kodo，新用户有免费额度，绑定自有域名后可直接访问；SDK `qiniu`。
- **阿里云 OSS**：新用户有免费额度，支持私有 Bucket + 签名 URL；SDK `ali-oss`。
- 免费额度与价格以各厂商官网当前说明为准，上线前确认计费规则与流量费用。

### 2.3 必做处理

1. **剥离 EXIF**：上传图片可能含 GPS、设备型号等隐私信息，用 `sharp` 处理后再上传：

   ```js
   import sharp from 'sharp';
   const buffer = await sharp(req.file.buffer).rotate().webp({ quality: 82 }).toBuffer();
   ```

2. **不要公开 Bucket**：故事照片可能含隐私，用签名 URL 控制访问时长。
3. **删除联动**：删除故事时调用 `storage.delete(objectKey)`；若图片被多处引用，用引用计数或延迟删除。
4. **内容审核**：接入文本与图片审核服务，未通过审核的内容不进入公开列表。

---

## 3. 认证升级

演示会话（昵称换 token，token 明文存 localStorage）**不可用于生产**。建议：

- 使用微信 / 手机号等 OAuth 登录，服务端签发 JWT，放入 `HttpOnly + Secure + SameSite=Lax` Cookie。
- `authorId` 来自已验证会话，绝不从请求体读取。
- 为写接口增加速率限制（如 `express-rate-limit`），为详情接口增加随机 ID（避免可枚举短 ID）。
- 从 `seed.js` 中移除演示 token：`demo-lin` / `demo-zhe` / `demo-momo` / `demo-zhou`。

---

## 4. 地图密钥与合规

### 4.1 当前（WorkBuddy 预览）

`web/index.html` 使用腾讯地图 GL JS 代理模式：

```html
<script>
  window._TMapSecurityConfig = {
    serviceHost: 'http://127.0.0.1:__WB_HTTP_PORT__/_TMapService/_wbt/__WB_TMAP_SECRET__',
  };
</script>
<script src="https://map.qq.com/api/gljs?v=1.exp"></script>
```

占位符由 WorkBuddy 运行时替换，**不要手动填写，也不要提交任何真实密钥**。

### 4.2 独立部署 / 切换到高德地图

1. 前往高德开放平台控制台 <https://console.amap.com> 注册开发者并创建应用。
2. 添加 Key，平台选择「Web 端 (JS API)」，配置 Referer 白名单（限制到你的域名）。
3. 将 SDK 引入替换为高德 JS API，密钥写成显式占位符：

   ```html
   <script src="https://webapi.amap.com/maps?v=2.0&key=请在高德开放平台申请自己的key并替换此占位符"></script>
   ```

4. 地图图层代码需从 `TMap.*` 改为 `AMap.*`（`MultiMarker` → `AMap.Marker`，`MarkerCluster` → `AMap.MarkerCluster`，热力 → `AMap.HeatMap`）。坐标同为 GCJ-02，无需转换。
5. **生产环境的密钥不要明文写在前端**：应通过后端代理转发地图服务请求，并对 Referer 做校验。
6. 遵守国内测绘合规要求：使用具备资质的地图服务、保留审图号、境内存储地理数据，不标注军事管理区等敏感坐标。

---

## 5. 上线检查清单

- [ ] 替换演示数据与演示 token，清空 `db.json`
- [ ] 接入正式数据库并创建空间索引
- [ ] 对象存储私有化 + 签名 URL + EXIF 剥离
- [ ] 认证升级为 HttpOnly Cookie / OAuth，移除 localStorage token
- [ ] 文本与图片内容审核、举报下架流程
- [ ] 所有接口参数绑定、速率限制、随机 ID
- [ ] HTTPS 与 CSP 配置
- [ ] 地图密钥走后端代理，域名白名单生效
- [ ] 隐私政策中说明坐标、照片、时间的收集与使用范围
