#!/usr/bin/env python3
"""Draws the simple front and rear faces of the 3D models. Everything here is drawn from scratch: rectangles, circles and holes
that show where a port, a drive or a fan is. No photo, no figure of a manual and no logo is used.
Run: python3 tools/draw_faces.py   (needs Pillow). It writes assets/tex/*.jpg and assets/pod/*.jpg."""
import math, os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets"); S = 3; K = 0.8163
STEEL, LINE, HOLE, BLACK, DARK = "#cdd3d5", "#8f999d", "#23292c", "#14181a", "#2d3336"

class Face:
    def __init__(s, w, h, bg=STEEL, k=1.0): s.w, s.h, s.k = w, h, k; s.im = Image.new("RGB", (w * S, h * S), bg); s.d = ImageDraw.Draw(s.im)
    def q(s, *v): return [x * s.k * S for x in v]
    def box(s, x0, y0, x1, y1, c, r=0, line=None, lw=1):
        a = s.q(x0, y0, x1, y1); s.d.rounded_rectangle(a, radius=r * s.k * S, fill=c, outline=line, width=int(lw * S) if line else 0)
    def dot(s, x, y, r, c, line=None, lw=1): a = s.q(x - r, y - r, x + r, y + r); s.d.ellipse(a, fill=c, outline=line, width=int(lw * S) if line else 0)
    def seg(s, x0, y0, x1, y1, c, w=2): s.d.line(s.q(x0, y0, x1, y1), fill=c, width=max(1, int(w * s.k * S)))
    def poly(s, p, c): s.d.polygon([(x * s.k * S, y * s.k * S) for x, y in p], fill=c)
    def arc(s, x, y, r, a, b, c, w): s.d.arc(s.q(x - r, y - r, x + r, y + r), a, b, fill=c, width=int(w * s.k * S))
    def text(s, x, y, t, size, c): s.d.text(s.q(x, y), t, fill=c, font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(size * s.k * S)), anchor="mm")
    def grid(s, x0, y0, x1, y1, p=15, g=10, c=HOLE):
        y = y0
        while y + g <= y1 + .1:
            x = x0
            while x + g <= x1 + .1: s.box(x, y, x + g, y + g, c, 2); x += p
            y += p
    def hexes(s, x0, y0, x1, y1, r=8):
        row, y = 0, y0
        while y <= y1:
            x = x0 + (r * 1.15 if row % 2 else 0)
            while x <= x1: s.poly([(x + r * math.cos(math.pi / 3 * i + math.pi / 6), y + r * math.sin(math.pi / 3 * i + math.pi / 6)) for i in range(6)], HOLE); x += r * 2.3
            y += r * 2; row += 1
    def screw(s, x, y, r=9): s.dot(x, y, r, "#dfe3e4", LINE, .6); s.seg(x - r * .5, y, x + r * .5, y, LINE, 1.6); s.seg(x, y - r * .5, x, y + r * .5, LINE, 1.6)
    def rj45(s, x0, y0, x1, y1): s.box(x0, y0, x1, y1, "#e4e7e8", 2, LINE, .5); w = x1 - x0; s.box(x0 + w * .16, y0 + 6, x1 - w * .16, y1 - 10, BLACK, 1); s.box(x0 + w * .32, y1 - 12, x1 - w * .32, y1 - 4, BLACK); s.box(x0 + 3, y0 + 3, x0 + 12, y0 + 9, "#3aa655"); s.box(x1 - 12, y0 + 3, x1 - 3, y0 + 9, "#e0a63a")
    def cage(s, x0, y0, x1, y1): s.box(x0, y0, x1, y1, "#b4bbbe", 2, LINE, .5); s.box(x0 + 5, y0 + 5, x1 - 5, y1 - 5, BLACK, 1); s.seg(x0 + 12, y1 - 13, x1 - 12, y1 - 13, "#4b5357", 2)
    def save(s, path): p = os.path.join(ROOT, path); os.makedirs(os.path.dirname(p), exist_ok=True); s.im.resize((s.w, s.h), Image.LANCZOS).save(p, quality=90)

# server, front: two port modules, eight drives, one service module
f = Face(1600, 159, k=K); f.box(0, 186, 1960, 196, LINE)
f.box(14, 6, 560, 98, "#d8dddf", 3, LINE, .5); f.box(14, 102, 560, 184, "#d8dddf", 3, LINE, .5); f.screw(36, 40, 12); f.screw(36, 82, 8); f.grid(78, 24, 545, 72, 19, 12); f.grid(24, 110, 555, 178, 15, 10)
f.cage(72, 120, 188, 178); f.cage(275, 120, 391, 178); f.rj45(452, 116, 548, 180); f.box(566, 4, 600, 186, "#aeb6b9", 3); f.box(606, 6, 1186, 190, "#3a4145")
for i in range(8): x = 620 + 70.4 * i; f.box(x, 18, x + 58, 178, "#e6e2d2", 3, "#8c8a7e", .5); f.grid(x + 14, 36, x + 46, 130, 12, 7, "#4c4c46"); f.box(x + 3, 150, x + 55, 174, "#2f66b3", 3)
f.box(1184, 4, 1350, 186, DARK, 3); f.dot(1214, 42, 9, BLACK, LINE, .5); f.dot(1259, 42, 9, BLACK, LINE, .5); f.rj45(1200, 66, 1275, 118); f.box(1202, 124, 1273, 168, "#d8dddf", 2); f.box(1210, 132, 1265, 160, BLACK); f.box(1288, 64, 1322, 80, "#9aa3a7", 3); f.box(1286, 132, 1322, 160, BLACK, 3, LINE, .5)
f.box(1370, 6, 1920, 98, "#d8dddf", 3, LINE, .5); f.box(1370, 102, 1920, 184, "#d8dddf", 3, LINE, .5); f.screw(1398, 34, 12); f.screw(1398, 78, 8); f.grid(1440, 24, 1465, 72, 15, 10); f.rj45(1464, 18, 1552, 80); f.dot(1570, 60, 9, HOLE); f.dot(1600, 60, 9, HOLE); f.cage(1628, 20, 1720, 78); f.cage(1724, 20, 1814, 78); f.grid(1824, 24, 1905, 80, 19, 12); f.grid(1382, 110, 1912, 178, 15, 10); f.cage(1430, 120, 1546, 178); f.cage(1632, 120, 1748, 178); f.save("tex/srvF.jpg")

# server, rear: coolant connectors at both ends, four connector groups, the busbar clip in the middle
f = Face(1600, 157, k=K); f.box(0, 0, 1960, 6, LINE); f.box(0, 180, 1960, 192, "#b9c1c4")
def group(x): f.box(x, 30, x + 294, 168, "#1a1f21", 10, "#b0793a", .8); [f.box(x + 22 + 174 * i, 20, x + 98 + 174 * i, 92, "#22282b", 12) or f.dot(x + 60 + 174 * i, 60, 21, BLACK, "#4b5357", .8) for i in (0, 1)]; f.box(x + 98, 26, x + 196, 82, STEEL); f.grid(x + 104, 28, x + 192, 80, 18, 12); [f.box(x + 12 + 138 * i, 104, x + 144 + 138 * i, 158, "#30373a", 3, "#596267", .5) for i in (0, 1)]
for x in (188, 520, 1148, 1482): group(x)
f.grid(480, 24, 520, 150, 18, 12); f.grid(1440, 24, 1480, 150, 18, 12)
for cx in (74, 1884): f.box(cx - 66, 8, cx + 66, 150, "#dce1e2", 4, LINE, .6); f.dot(cx, 76, 53, HOLE); f.dot(cx, 76, 43, "#aab3b6", LINE, .8); f.dot(cx, 76, 25, "#e3e7e8", LINE, .8)
for cx in (166, 1794): f.dot(cx, 62, 11, BLACK, "#eef0f1", 1); f.dot(cx, 98, 11, BLACK, "#eef0f1", 1)
f.box(900, 10, 1062, 180, "#c3cacc", 4, LINE, .6); f.box(921, 14, 1041, 162, BLACK, 5); [f.box(934 + 52 * i, 26, 976 + 52 * i, 150, "#363d40", 3) for i in (0, 1)]
for x in (72, 500, 1462, 1890): f.screw(x, 170, 10)
f.save("tex/srvR.jpg")

# power shelf, front: a small control module and six power supplies, each with a fan and an orange handle
f = Face(1600, 149, k=K); f.box(4, 6, 86, 176, "#dce1e2", 3, LINE, .6); f.box(8, 12, 76, 36, "#2f66b3", 4); f.rj45(14, 46, 68, 118); f.box(22, 142, 30, 158, HOLE); f.dot(50, 150, 8, HOLE)
for i in range(6):
    x = 92 + 311.5 * i; f.box(x, 4, x + 302, 176, "#dce1e2", 3, LINE, .7); f.box(x + 36, 8, x + 66, 172, "#e8801f", 13); f.box(x + 256, 60, x + 280, 138, "#e8801f", 9); cx = x + 162; f.dot(cx, 90, 82, "#aab3b6"); f.dot(cx, 90, 77, "#22282b")
    for r in (20, 38, 56, 74): f.arc(cx, 90, r, 0, 360, "#cfd5d7", 5)
    f.seg(cx - 54, 36, cx + 54, 144, "#cfd5d7", 7); f.seg(cx - 54, 144, cx + 54, 36, "#cfd5d7", 7); f.dot(cx, 90, 14, "#cfd5d7")
    [f.dot(cx + a * 71, 90 + b * 71, 9, "#eef0f1", LINE, .5) for a in (-1, 1) for b in (-1, 1)]; f.box(x + 270, 18, x + 278, 32, "#3aa655", 2); f.box(x + 270, 44, x + 278, 56, "#e0a63a", 2)
f.save("tex/psF.jpg")

# power shelf, rear: the inlet, the clip for the busbar, two network ports
f = Face(1600, 155, k=K); f.box(4, 6, 760, 184, "#dce1e2", 3, LINE, .6); f.hexes(36, 36, 232, 168); f.hexes(256, 36, 680, 58); f.hexes(256, 160, 680, 164); f.box(286, 74, 692, 138, "#1f4f9c", 4)
[f.dot(336 + 50.4 * i, 104, 21, "#12326a", "#4f86d8", 1.2) or f.dot(336 + 50.4 * i, 104, 8, "#e7eaeb") for i in range(7)]; [f.screw(x, 104, 13) for x in (266, 712)]; [f.screw(x, 30, 12) for x in (82, 368, 700)]
f.box(790, 4, 916, 186, "#c3cacc", 3, LINE, .6); f.dot(853, 94, 46, "#dfe3e4", LINE, .8); f.screw(853, 94, 14); f.box(918, 0, 1040, 190, BLACK); [f.box(926, 46 + 46 * i, 936, 62 + 46 * i, "#d0a03a") or f.box(1022, 46 + 46 * i, 1032, 62 + 46 * i, "#d0a03a") for i in range(3)]; f.box(1042, 4, 1174, 186, "#c3cacc", 3, LINE, .6); [f.dot(1104, y, 44, "#dfe3e4", LINE, .8) or f.screw(1104, y, 13) for y in (47, 141)]
f.box(1180, 6, 1956, 184, "#dce1e2", 3, LINE, .6); f.hexes(1284, 36, 1690, 58); f.hexes(1274, 90, 1660, 132); f.hexes(1244, 160, 1680, 164); f.rj45(1716, 38, 1786, 90); f.rj45(1716, 108, 1786, 160); f.hexes(1810, 44, 1930, 148); [f.screw(x, 32, 12) for x in (1259, 1592, 1864)]; f.save("tex/psR.jpg")

# rack PDU, front and rear
K2 = 700 / 980; f = Face(1400, 135, "#23282a", K2); f.box(0, 0, 1960, 5, "#3b4245")
for x, n, c in ((234, "3", "#3a55b8"), (554, "2", "#2a9d57"), (884, "1", "#ee8f2c")): f.box(x - 38, 28, x + 38, 102, c, 10); f.text(x, 65, n, 54, "#fff"); f.box(x - 72, 106, x + 72, 182, "#3a4145", 4); f.box(x - 14, 114, x + 60, 174, "#22282b", 4, "#596267", .8); f.text(x + 34, 146, "ON", 20, "#6fd08c"); f.text(x - 44, 146, "OFF", 18, "#6fd08c")
f.box(1398, 8, 1866, 184, "#363c3f", 10); f.rj45(1458, 20, 1516, 74); f.rj45(1520, 20, 1584, 74); f.box(1594, 32, 1622, 74, "#c3cacc", 3); f.box(1632, 14, 1666, 78, "#c3cacc", 3); f.box(1639, 20, 1659, 70, BLACK, 2); f.rj45(1468, 98, 1540, 158); f.rj45(1544, 98, 1618, 158); f.box(1692, 32, 1816, 164, "#eef2f3", 4); f.box(1692, 32, 1816, 44, "#2a9d57"); [f.box(1702, 62 + 26 * i, 1702 + (100, 78, 90)[i], 74 + 26 * i, "#9aa6ab", 3) for i in range(3)]; f.save("tex/pduF.jpg")
f = Face(1400, 139, "#1c2123", K2); f.dot(108, 96, 88, "#2c3235", "#596267", 1); [f.dot(108 + 54 * math.cos(a * math.pi / 3), 96 + 54 * math.sin(a * math.pi / 3), 12, "#d0a03a") for a in range(6)]; f.dot(108, 96, 12, "#d0a03a"); [f.screw(x, y, 12) for x in (34, 194) for y in (16, 178)]
for i in range(13):
    x = 276 + 121.5 * i if i < 6 else 1146 + 121.5 * (i - 6)
    if i == 12: break
    c = "#e07b2a" if i < 4 else "#6fb044" if i < 8 else "#2f8fd8"; f.box(x, 0, x + 116, 14, c); f.box(x, 178, x + 116, 194, c); f.box(x + 6, 22, x + 110, 170, "#2c3235", 10, "#4b5357", .8); f.poly([(x + 22, 48), (x + 74, 48), (x + 94, 70), (x + 94, 124), (x + 74, 146), (x + 22, 146)], "#3d4548"); f.box(x + 30, 64, x + 52, 74, BLACK); f.box(x + 30, 120, x + 52, 130, BLACK); f.box(x + 58, 90, x + 84, 104, BLACK)
f.box(1886, 14, 1950, 176, "#4b5357", 6); f.save("tex/pduR.jpg")

# rack controller, front
f = Face(1600, 137, "#b5bbbd", k=K); f.box(134, 8, 1826, 162, "#c6ccce", 3, LINE, .6); [f.box(170 + 32 * i, 18, 188 + 32 * i, 26, HOLE, 2) for i in range(52)]; [f.screw(x, 84, 24) for x in (66, 1878)]
for x in (168, 256): f.rj45(x, 44, x + 74, 100); f.box(x + 6, 106, x + 68, 130, BLACK, 2)
for i in range(4): f.dot(358 + 44 * i, 46, 8, "#dfe3e4", LINE, .6); f.box(346 + 44 * i, 58, 370 + 44 * i, 126, "#dfe3e4", 8, LINE, .6); f.box(354 + 44 * i, 74, 362 + 44 * i, 110, BLACK, 3); f.dot(358 + 44 * i, 140, 8, "#dfe3e4", LINE, .6)
for x in (572, 666, 778, 872): f.dot(x, 92, 40, "#dfe3e4", LINE, .8); f.dot(x, 92, 31, "#22282b"); [f.dot(x + 15 * math.cos(a * 2.09), 92 + 15 * math.sin(a * 2.09), 4, "#c9a24a") for a in range(3)]
f.text(616, 147, "LEAK", 15, "#4c585e"); f.text(826, 147, "VALVE", 15, "#4c585e"); f.dot(958, 104, 20, "#dfe3e4", "#4c585e", 1); f.dot(1037, 112, 17, "#57b9d8"); f.box(1082, 98, 1096, 132, BLACK, 4); f.box(1124, 48, 1452, 152, "#ccd2d4", 3, "#4c585e", 1); f.box(1454, 48, 1780, 152, "#ccd2d4", 3, "#4c585e", 1); f.save("tex/ircF.jpg")

# CDU, front: a blank door, a grille, three network ports, the touchscreen
f = Face(1041, 435, "#d5dadc"); f.seg(0, 62, 335, 62, LINE, 2); f.seg(335, 0, 335, 435, "#5a666b", 3); f.box(340, 68, 655, 248, "#dfe3e4", 4, LINE, 1); f.grid(356, 92, 482, 226, 11, 7, "#7d888c"); f.grid(502, 92, 628, 226, 11, 7, "#7d888c"); [f.screw(x, y, 8) for x in (352, 640) for y in (82, 238)]
f.box(658, 10, 1000, 245, "#a9b1b4", 3); f.box(716, 78, 940, 194, "#10181b", 4); [f.box(738 + 66 * i, 104, 786 + 66 * i, 146, c, 4) for i, c in enumerate(("#2f8fd8", "#2a9d57", "#e0a63a"))]; f.box(738, 162, 916, 170, "#4b5a60", 3)
for x in (375, 494, 613): f.box(x - 22, 268, x + 22, 356, "#2a3033", 5); f.rj45(x - 17, 288, x + 17, 334)
f.box(1000, 336, 1022, 396, "#2f66b3", 4); f.seg(998, 245, 998, 435, LINE, 2); f.save("tex/cduF.jpg")

# plates and side panels
f = Face(1188, 99, "#cfd5d7"); f.poly([(0, 26), (120, 26), (165, 4), (1010, 4), (1055, 26), (1188, 26), (1188, 0), (0, 0)], "#aab3b6"); f.box(362, 34, 798, 94, "#dce1e2", 14, LINE, 1.4); f.save("tex/trimT.jpg")
f = Face(1188, 84, "#cfd5d7"); f.poly([(0, 60), (150, 66), (200, 76), (1000, 76), (1050, 40), (1188, 30), (1188, 84), (0, 84)], "#9aa4a8"); f.save("tex/trimB.jpg")
f = Face(560, 1422, "#cfd5d7"); [f.seg(x, 0, x, 1422, LINE, 2) for x in (146, 446)]; [f.dot(x + a, y + b, 4, "#5a666b") for x in (70, 500) for y in (48, 1374) for a in (-14, 14) for b in (-14, 14)]; [f.dot(x, 220 + 196 * i, 3, "#8f999d") for x in (24, 118, 474, 536) for i in range(6)]; f.save("tex/sideP.jpg")
f = Face(124, 1706, "#cfd5d7"); [f.box(20, 50 + 33 * i, 60, 66 + 33 * i, "#e9ecec", 3, LINE, .6) or f.box(74, 50 + 33 * i, 104, 66 + 33 * i, "#8f999d", 3) for i in range(49)]; f.save("tex/sideS.jpg")
Face(108, 44).save("tex/logo.jpg")

# small pieces of circuit board and the label on the lid
def board(w, h, n): f = Face(w, h, "#1f6b4a"); [f.box((i * 73) % w, (i * 131) % h, (i * 73) % w + 7 + i % 5 * 3, (i * 131) % h + 5 + i % 4 * 3, ("#d2b36a", "#dfe3e4", "#22332c", "#174f37")[i % 4], 1) for i in range(n)]; return f
f = board(522, 342, 150); f.poly([(26, 118), (150, 118), (150, 66), (244, 66), (244, 12), (404, 12), (404, 120), (522, 212), (522, 342), (26, 342)], "#dfe3e4"); [f.seg(40 + 13 * i, 122, 40 + 13 * i, 342, "#b9c1c4", 2) for i in range(36)]; f.save("tex/bf3Top.jpg")
board(480, 210, 190).save("tex/osfpTop.jpg"); board(104, 1040, 170).save("tex/pcbTop.jpg")
f = board(292, 336, 80); f.box(8, 26, 30, 270, "#d2a63a"); [f.box(38, y, 140, y + 62, "#3a4145", 8, "#8f999d", 1) for y in (40, 114, 190)]; f.dot(26, 310, 22, "#2f66b3", "#eef0f1", 2); f.save("tex/pdbTop.jpg")
f = Face(300, 220, "#fbfcfc"); f.box(2, 2, 160, 218, "#fbfcfc", 4, "#4c585e", 1.4); f.box(170, 2, 298, 218, "#fbfcfc", 4, "#4c585e", 1.4); f.box(20, 40, 142, 130, "#e7ebec", 4); [f.box(34 + 26 * (i % 4), 52 + 24 * (i // 4), 54 + 26 * (i % 4), 70 + 24 * (i // 4), "#9aa4a8", 3) for i in range(12)]; [f.box(20, 146 + 16 * i, 130 - 18 * i, 154 + 16 * i, "#9aa4a8", 3) for i in range(4)]; [f.dot(192, 30 + 28 * i, 8, "#4c585e") or f.box(210, 26 + 28 * i, 280, 34 + 28 * i, "#9aa4a8", 3) for i in range(7)]; f.save("tex/lidLabel.jpg")

# two network switches, front
def port(f, x, y, w, h): f.box(x, y, x + w, y + h, "#6d777b", 2); f.box(x + 3, y + 3, x + w - 3, y + h - 3, "#0c0f10", 1); f.seg(x + 7, y + h - 8, x + w - 7, y + h - 8, "#343c40", 2)
f = Face(872, 350, "#262b2e"); [f.grid(4, 8, 26, 344, 9, 6, "#0c0f10"), f.grid(846, 8, 868, 344, 9, 6, "#0c0f10")]
for bx in (123, 341, 558):
    for by in (29, 143, 257):
        f.grid(bx, by - 18, bx + 186, by - 4, 8, 5, "#0c0f10"); f.box(bx, by + 30, bx + 186, by + 36, "#c9b98a"); [port(f, bx + 47 * i, by + d, 45, 28) for i in range(4) for d in (1, 38)]
port(f, 50, 178, 48, 30); [f.box(x, 178, x + 34, 230, "#c3cacc", 3) or f.box(x + 6, 184, x + 28, 202, BLACK, 2) or f.box(x + 6, 206, x + 28, 224, BLACK, 2) for x in (758, 800)]; f.save("pod/q3400.jpg")
f = Face(1100, 204, "#262b2e"); [f.box(x, 0, x + 52, 204, "#a89a75", 4) or f.dot(x + 26, 152, 17, "#22282b", "#d6cba9", 2) for x in (0, 1048)]
for r in range(4): f.grid(112, (30, 74, 118, 162)[r] - 9, 962, (30, 74, 118, 162)[r] - 3, 9, 5, "#0c0f10"); [port(f, 112 + 53.4 * i, (32, 72, 114, 152)[r], 51, 32) for i in range(16)]
[f.box(994, y, 1024, y + 26, "#c3cacc", 3) or f.box(999, y + 5, 1019, y + 20, BLACK, 2) for y in (66, 96)]; [f.dot(998 + 9 * i, 28, 3, "#3aa655") for i in range(4)]; f.save("pod/sn5600.jpg")
print("faces written to", os.path.normpath(ROOT))
