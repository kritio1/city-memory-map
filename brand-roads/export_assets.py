# -*- coding: utf-8 -*-
"""方案C「里程年轮」多尺寸 PNG + 印刷 PDF 导出。
用 Pillow 按 SVG 几何重绘（4x 超采样抗锯齿），reportlab 输出矢量 PDF。
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# 注册中文字体（TTC 需指定 subfontIndex）
pdfmetrics.registerFont(TTFont("CN-Bold", str(Path("C:/Windows/Fonts/msyhbd.ttc")), subfontIndex=0))

HERE = Path(__file__).parent
OUT = HERE / "exports"
OUT.mkdir(exist_ok=True)

# 品牌色
TERRA = "#C1663F"   # 赭陶 - 环
WHEAT = "#C9A227"   # 麦金 - 刻度
INK = "#3E2E24"     # 深墨棕 - 图钉
CREAM = "#F7EFE2"   # 暖米 - 底

FONT_PATH = Path("C:/Windows/Fonts/msyhbd.ttc")
FONT_LORA = Path("C:/Windows/Fonts/Georgia.ttf")


def hex_rgba(h, a=255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def draw_mark(draw, s):
    """在 s×s 画布上绘制图形标（坐标按 200 基准缩放）"""
    k = s / 200.0
    def sc(v): return int(round(v * k))

    # 暖米底圆角方块
    draw.rounded_rectangle([sc(8), sc(8), sc(192), sc(192)], radius=sc(48), fill=hex_rgba(CREAM))

    # 外环：赭陶（用同心圆描边模拟）
    r_out, w_out = sc(66), max(1, sc(15))
    draw.ellipse([sc(100) - r_out, sc(100) - r_out, sc(100) + r_out, sc(100) + r_out],
                 outline=hex_rgba(TERRA), width=w_out)

    # 内环：麦金虚线刻度（沿圆周画短弧）
    r_in, w_in = sc(45), max(1, sc(6))
    dashes = 22
    for i in range(dashes):
        a0 = (i / dashes) * 2 * math.pi
        a1 = a0 + (3 / 360) * 2 * math.pi * 4  # 短划线长度
        pts = []
        for t in range(5):
            a = a0 + (a1 - a0) * t / 4
            pts.append((sc(100) + r_in * math.cos(a), sc(100) + r_in * math.sin(a)))
        draw.line(pts, fill=hex_rgba(WHEAT), width=w_in, joint="curve")

    # 中心定位图钉：三段贝塞尔的等距采样，顺序 = 左半圆 → 左下 → 底弧 → 右下 → 右上半圆
    # 用三次贝塞尔求值，与 SVG 的 path 完全同构，避免自交
    def bez(p0, p1, p2, p3, n):
        out = []
        for i in range(1, n + 1):
            t = i / n
            u = 1 - t
            x = u**3 * p0[0] + 3*u*u*t * p1[0] + 3*u*t*t * p2[0] + t**3 * p3[0]
            y = u**3 * p0[1] + 3*u*u*t * p1[1] + 3*u*t*t * p2[1] + t**3 * p3[1]
            out.append((sc(x), sc(y)))
        return out

    pin = [(sc(100), sc(70))]
    pin += bez((100,70), (84,70), (72,82), (72,98), 12)    # 左上半圆
    pin += bez((72,98),  (72,118), (100,140), (100,140), 14)  # 左侧收窄到底部尖点
    pin += bez((100,140),(100,140), (128,118), (128,98), 14)  # 右侧从尖点展开
    pin += bez((128,98), (128,82), (116,70), (100,70), 12)  # 右上半圆，闭合回起点
    draw.polygon(pin, fill=hex_rgba(INK))
    # 图钉中心孔
    rh = sc(10)
    draw.ellipse([sc(100) - rh, sc(98) - rh, sc(100) + rh, sc(98) + rh], fill=hex_rgba(CREAM))


def export_png(size, name):
    scale = 4
    S = size * scale
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    draw_mark(d, S)
    img = img.resize((size, size), Image.LANCZOS)
    path = OUT / name
    img.save(path)
    print(f"  PNG {size}x{size} -> {path.name}")


def export_horizontal_png(width, name):
    """横版：560x140 基准"""
    scale = 4
    H = 140
    W = width
    k = width / 560.0
    SW = int(W * scale)
    SH = int(H * k * scale)
    img = Image.new("RGBA", (SW, SH), hex_rgba(CREAM))
    d = ImageDraw.Draw(img)

    # 左侧图形标 104x104
    mark_size = int(104 * k * scale)
    mark = Image.new("RGBA", (mark_size, mark_size), (0, 0, 0, 0))
    draw_mark(ImageDraw.Draw(mark), mark_size)
    img.paste(mark, (int(6 * k * scale), int((H * k - 104 * k) / 2 * scale)), mark)

    # 中文品牌名
    fp = int(42 * k * scale)
    font = ImageFont.truetype(str(FONT_PATH), fp)
    x0 = int(128 * k * scale)
    d.text((x0, int(18 * k * scale)), "道路交通地图", font=font, fill=hex_rgba(INK))

    # 赭陶短线
    d.rectangle([x0, int(76 * k * scale), x0 + int(34 * k * scale), int(79 * k * scale)],
                fill=hex_rgba(TERRA))

    # 英文副名
    fpe = int(14 * k * scale)
    font_e = ImageFont.truetype(str(FONT_LORA), fpe)
    d.text((x0, int(92 * k * scale)), "ROADS & MEMORIES", font=font_e, fill=hex_rgba("#8C5A3C"))

    img = img.resize((W, int(H * k)), Image.LANCZOS)
    path = OUT / name
    img.save(path)
    print(f"  PNG {W}x{int(H*k)} -> {path.name}")


def export_pdf():
    """矢量 PDF：图形标 + 横版，A4 页面，可直接送印"""
    path = OUT / "logo-c-print.pdf"
    c = canvas.Canvas(str(path), pagesize=(210 * mm, 297 * mm))
    c.setTitle("道路交通地图 Logo C - 里程年轮 (印刷版)")

    def pt(mmv): return mmv * mm

    # ===== 第 1 页：图形标 =====
    c.setFillColor(HexColor(CREAM))
    c.roundRect(pt(20), pt(200), pt(60), pt(60), pt(14), stroke=0, fill=1)
    # 外环
    c.setStrokeColor(HexColor(TERRA)); c.setLineWidth(pt(4.5))
    c.circle(pt(50), pt(230), pt(19.8), stroke=1, fill=0)
    # 内环虚线
    c.setStrokeColor(HexColor(WHEAT)); c.setLineWidth(pt(1.8))
    c.setDash(pt(0.9), pt(3.6))
    c.circle(pt(50), pt(230), pt(13.5), stroke=1, fill=0)
    c.setDash()
    # 图钉：圆 + 经典水滴尖底（两侧贝塞尔平滑收窄到尖点）
    c.setFillColor(HexColor(INK)); c.setStrokeColor(HexColor(INK))
    c.circle(pt(50), pt(234.5), pt(8.4), stroke=1, fill=1)
    p = c.beginPath()
    p.moveTo(pt(41.6), pt(233))
    p.curveTo(pt(41.6), pt(224), pt(50), pt(216), pt(50), pt(216))
    p.curveTo(pt(50), pt(216), pt(58.4), pt(224), pt(58.4), pt(233))
    p.close()
    c.drawPath(p, stroke=1, fill=1)
    c.setFillColor(HexColor(CREAM))
    c.circle(pt(50), pt(234.5), pt(3), stroke=0, fill=1)

    c.setFont("Helvetica", 10)
    c.setFillColor(HexColor(INK))
    c.drawString(pt(20), pt(190), "Option C / Mile Ring - Brand Mark")
    c.setFont("Helvetica", 8)
    c.drawString(pt(20), pt(184), "Colors: Terra #C1663F / Wheat #C9A227 / Ink #3E2E24 / Cream #F7EFE2")
    c.showPage()

    # ===== 第 2 页：横版 =====
    c.setFillColor(HexColor(CREAM))
    c.rect(0, 0, 210 * mm, 297 * mm, stroke=0, fill=1)
    # 简化横版示意：图形标 + 文字
    c.setFillColor(HexColor(CREAM))
    c.roundRect(pt(20), pt(200), pt(40), pt(40), pt(9.6), stroke=0, fill=1)
    c.setStrokeColor(HexColor(TERRA)); c.setLineWidth(pt(3))
    c.circle(pt(40), pt(220), pt(12), stroke=1, fill=0)
    c.setStrokeColor(HexColor(WHEAT)); c.setLineWidth(pt(1.2)); c.setDash(pt(0.6), pt(2.4))
    c.circle(pt(40), pt(220), pt(8.2), stroke=1, fill=0); c.setDash()
    c.setFillColor(HexColor(INK))
    c.circle(pt(40), pt(222.5), pt(5), stroke=0, fill=1)

    c.setFillColor(HexColor(INK))
    c.setFont("CN-Bold", 16)
    c.drawString(pt(70), pt(218), "道路交通地图")
    c.setFillColor(HexColor(TERRA))
    c.rect(pt(70), pt(211), pt(14), pt(1), stroke=0, fill=1)
    c.setFillColor(HexColor("#8C5A3C"))
    c.setFont("Helvetica", 8)
    c.drawString(pt(70), pt(204), "ROADS & MEMORIES")

    c.setFillColor(HexColor(INK)); c.setFont("Helvetica", 10)
    c.drawString(pt(20), pt(180), "Option C / Horizontal Lockup")
    c.setFont("Helvetica", 8)
    c.drawString(pt(20), pt(174), "For print: convert text to outlines and CMYK before press.")
    c.showPage()

    c.save()
    print(f"  PDF -> {path.name}")


if __name__ == "__main__":
    print("导出 PNG 多尺寸：")
    for sz in [32, 64, 128, 180, 256, 512, 1024]:
        export_png(sz, f"logo-c-{sz}.png")
    print("导出横版 PNG：")
    export_horizontal_png(1120, "logo-c-horizontal-1120.png")
    print("导出印刷 PDF：")
    export_pdf()
    print("完成。输出目录:", OUT)
