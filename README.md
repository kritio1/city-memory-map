# 城市记忆地图

在一个有故事的地点，留下你的记忆：第一次表白的长椅、外婆家的老房子、大学时常去的深夜食堂。别人可以在地图上看见这些印记，也可以按城市、情绪和时间线翻阅。

## 快速开始

```bash
npm run install:all   # 安装 root / server / web 三处依赖
npm run dev           # 同时启动前后端
```

- 前端：http://127.0.0.1:5173
- 后端：http://127.0.0.1:4000
- 首次启动自动写入 14 条演示故事（覆盖 6 座城市、7 种情绪），地图点位与筛选开箱可见。
- **地图免密钥**：在 WorkBuddy 预览环境打开时，腾讯地图 SDK 的密钥由本地代理持有，前端零密钥。占位符 `__WB_HTTP_PORT__` / `__WB_TMAP_SECRET__` 由运行时替换，请勿手动填写。

## 技术栈与合规决策

| 层 | 选型 | 说明 |
|---|---|---|
| 前端 | React 18 + Vite | 轻量、构建快 |
| 地图 | 腾讯地图 GL JS | 国内合规地图服务；支持 `MultiMarker` / `MarkerCluster` / `MultiCircle` |
| 后端 | Node.js + Express | 与前端同语言，便于快速迭代 |
| 存储 | JSON 文件 + Repository 抽象 | 零外部依赖即可运行；生产可无缝替换 MongoDB / PostgreSQL+PostGIS |
| 图片 | multer 本地存储 + 存储接口 | 生产可替换七牛云 / 阿里云 OSS |

> **关于 Mapbox**：Mapbox 及 Leaflet + OpenStreetMap 等境外地图源在国内存在测绘合规风险（审图号、坐标系与数据出境问题）。本项目按合规要求改用腾讯地图 GL JS，接口层已隔离，若需高德地图可参考 `docs/PRODUCTION.md` 替换。

> **坐标系**：所有经纬度使用 GCJ-02（火星坐标），与腾讯/高德地图一致。

## 已实现功能

1. **创建故事**：点击地图任意位置弹出创建面板 → 文字 + 照片（最多 4 张）+ 情绪标签 + 地点描述 → 提交后即时生成印章标记。
2. **多维浏览**：城市 / 情绪 / 时间线筛选；印记（单标记）、聚合（数字聚合）、热力（情绪色叠加）三种分布视图。
3. **时间胶囊**：立即公开 / 1 年后 / 3 年后 / 自定义日期。未到期仅作者可见，到期后服务端自动对所有人公开，无需定时任务。
4. **匿名发布**：实名 / 匿名切换。匿名故事对非作者彻底隐藏作者身份（接口不返回 `author` 与 `authorId`）。
5. **我的记忆**：查看自己发布的故事与封存中的胶囊（含倒计时），支持删除。

## 隐私与时间公开边界

| 场景 | 规则 |
|---|---|
| 未到期胶囊 | 列表、详情接口均不返回给非作者；直接访问 ID 返回 404 |
| 匿名故事 | 对非作者返回 `author: null`、`authorName: "匿名旅人"`；作者本人仍可见自己的署名 |
| 身份判断 | 完全由服务端依据请求 token 判定，客户端传入的身份字段不生效 |
| 时间判断 | 使用服务端当前时间，规避客户端改时钟绕过封存 |
| 图片 | 本地存储于 `server/uploads`，生产环境应使用带鉴权的私有 Bucket |

详见 `docs/ARCHITECTURE.md`。

## 项目结构

```
城市记忆地图/
├── package.json                 # 统一启动脚本
├── server/
│   ├── src/
│   │   ├── index.js             # 服务入口
│   │   ├── app.js               # 路由与校验
│   │   ├── store.js             # 存储抽象（JSON 实现）
│   │   ├── visibility.js        # 可见性 / 脱敏核心逻辑
│   │   ├── seed.js              # 演示数据
│   │   └── config.js
│   ├── data/db.json             # 运行时生成
│   └── uploads/                 # 运行时生成
├── web/
│   ├── index.html               # 腾讯地图 SDK（代理模式）
│   ├── src/
│   │   ├── App.jsx              # 状态与布局
│   │   ├── api.js               # 请求封装
│   │   ├── emotions.js          # 情绪配置 + 印章 SVG
│   │   ├── components/          # 地图 / 筛选 / 列表 / 详情 / 创建 / 登录
│   │   └── styles/              # 设计令牌 / 基础 / 组件
│   └── dist/                    # 构建产物
└── docs/
    ├── ARCHITECTURE.md          # 数据模型、接口、边界
    └── PRODUCTION.md            # 生产迁移与部署
```

## 主要接口

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/login` | 昵称换 token（演示会话） |
| GET | `/api/auth/me` | 当前用户 |
| GET | `/api/meta` | 情绪列表、城市列表 |
| GET | `/api/stories?city=&emotion=&from=&to=&bounds=&mine=1` | 故事列表（服务端可见性过滤） |
| GET | `/api/stories/:id` | 故事详情 |
| POST | `/api/stories` | 创建故事（multipart，含照片） |
| DELETE | `/api/stories/:id` | 删除自己的故事 |
| GET | `/uploads/:file` | 图片静态资源 |

## 验证状态

- `npm run build` 通过（41 modules）。
- 接口冒烟测试通过：登录、图片上传、匿名脱敏（访客 `author=null`）、时间胶囊边界（访客不可见 / 作者可见）。
