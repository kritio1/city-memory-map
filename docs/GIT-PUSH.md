# 推送到 GitHub

## 当前状态

| 项目 | 状态 |
|---|---|
| 本地仓库 | 已就绪，分支 `master`，5 次提交，工作区干净 |
| 提交者身份 | **未配置**（历史提交用临时身份 `WorkBuddy <dev@workbuddy.local>`） |
| 远程仓库 | **未配置**（本机网络无法访问 github.com） |
| 迁移包 | `city-memory-map.bundle`（428KB，含完整 5 段历史，58 个文件） |

## 为什么本机不能直接推

本机网络对 GitHub 主站不可达，实测结果：

```
https://github.com/                     超时（多个官方 IP 均失败）
https://ssh.github.com/  :443          超时
https://api.github.com/                 200  ← 仅 API 可达
git ls-remote https://github.com/...    schannel: server closed abruptly
```

`gh` 登录需要访问 `github.com/login/oauth/access_token`，因此 OAuth 授权也无法完成；
即使绕过登录，`git push` 目标仍是 `github.com`，同样会失败。

对比：`gitee.com` 与 `gitlab.com` 均可正常访问，git 通道实测可取到 HEAD。

## 推送步骤（在能访问 GitHub 的网络环境执行）

### 1. 建空仓库

打开 https://github.com/new ，填写仓库名（建议 `city-memory-map`），
**不要**勾选 "Add a README file" / ".gitignore" / "license"，保持空仓库。

### 2. 配置提交者身份（只影响本仓库）

```bash
git config user.name  "你的名字"
git config user.email "你的邮箱"
```

想隐藏真实邮箱，可用 GitHub 隐私邮箱：`<用户ID>+<用户名>@users.noreply.github.com`
（在 Settings → Emails 页面可看到自己的 noreply 地址）。

### 3. 绑定远程并推送

```bash
git remote add origin https://github.com/<你的用户名>/city-memory-map.git
git push -u origin master
```

首次推送会要求认证。GitHub 自 2021 年起**不再接受账号密码**，密码处需填
Personal Access Token（Settings → Developer settings → Personal access tokens，
勾选 `repo` 权限）。

推送完成后可切换到 `main` 分支名以符合 GitHub 默认习惯：

```bash
git branch -M main
git push -u origin main
```

## 备选：用 bundle 迁移到另一台机器

`city-memory-map.bundle` 是自包含的完整仓库快照，适合本机网络受限时搬运：

```bash
# 方式一：从 bundle 克隆出新仓库
git clone -b master city-memory-map.bundle city-memory-map

# 方式二：把 bundle 作为远程，直接拉取到已有仓库
git remote add bundle /path/to/city-memory-map.bundle
git fetch bundle
git merge bundle/master
```

已验证：从该 bundle 克隆可得到 58 个文件、5 段提交历史，与当前仓库一致。

## 一点提醒

- `server/public/`、`web/dist/`、`node_modules/`、`server/data/`、`server/uploads/*`
  已在 `.gitignore` 中排除，**不会**进入仓库；线上部署所需的前端产物需重新构建生成。
- 腾讯地图 Key 通过环境变量 `VITE_TMAP_KEY` 在构建时注入，**不在源码与提交历史里**。
  换机部署时需重新执行：`VITE_TMAP_KEY=<你的key> npm run build`。
- `*.bundle` 已加入 `.gitignore`，避免迁移包被误提交。
