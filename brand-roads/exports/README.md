# 方案 C「里程年轮」导出资产清单

## PNG 位图（透明/暖米底，4x 超采样抗锯齿）

| 文件 | 尺寸 | 用途 |
|---|---|---|
| `logo-c-32.png` | 32×32 | 网页小图标、收藏夹 |
| `logo-c-64.png` | 64×64 | 社媒头像、App 列表 |
| `logo-c-128.png` | 128×128 | Retina 图标、邮件签名 |
| `logo-c-180.png` | 180×180 | Apple Touch Icon |
| `logo-c-256.png` | 256×256 | PWA 图标基础尺寸 |
| `logo-c-512.png` | 512×512 | PWA / Android 主屏图标 |
| `logo-c-1024.png` | 1024×1024 | App Store 提交源图 |
| `logo-c-horizontal-1120.png` | 1120×280 | 网站顶栏、邮件签名、Banner |

## 印刷 PDF

`logo-c-print.pdf` — 2 页 A4 矢量：
- 第 1 页：图形标（含 CMYK 参考色值说明）
- 第 2 页：横版组合（中文品牌名已嵌入字体）

**送印前**：中文字体需转曲（Outline）；转为 CMYK 模式；赭陶参考值 C22 M68 Y72 K0。

## 重新生成

```bash
python export_assets.py   # 需 Python 3.11 + Pillow + reportlab
```

脚本用 4x 超采样绘制 PNG，reportlab 输出矢量 PDF。修改品牌色或几何后重跑即可。

## SVG 源文件（在上级目录）

- `option-c-ring.svg` — 图形标，网站/印刷首选
- `horizontal-c.svg` — 横版组合
- `favicon.svg` — 浏览器标签图标
