# Escape-Room: Grossvaters Berghütte als 3D-Raum (nahtlose Schleife, 4 s). Alle Positionen = Pixel der Klickfläche (1600×900).
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
o = opts(); N = 96; s = start('hut', N); s.eevee.taa_render_samples = 32; D = 14.0; W = math.tau / N
def k(y): return (D + y) / D
def P(px, py, y=0): return ((px - 800) / 100 * k(y), y, 4.5 + (450 - py) / 100 * k(y))
def S(v, y=0): return v / 100 * k(y)
def wood(name, a, b, scale=(1, 1, 9), rough=.5, coatv=.15):
    m = mat(name, a, 0, rough); nt = m.node_tree; n = nt.nodes; L = nt.links.new; bs = n['Principled BSDF']; coat(m, coatv)
    tc, mp, no, r, oi, ad, bu = [n.new('ShaderNode' + x) for x in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB', 'ObjectInfo', 'VectorMath', 'Bump')]
    mp.inputs['Scale'].default_value = scale; no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 7; no.inputs['Distortion'].default_value = .6
    r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].color = (*b, 1)
    L(tc.outputs['Object'], ad.inputs[0]); L(oi.outputs['Location'], ad.inputs[1]); L(ad.outputs[0], mp.inputs[0]); L(mp.outputs[0], no.inputs[0]); L(no.outputs[0], r.inputs[0]); L(r.outputs[0], bs.inputs['Base Color']); bu.inputs['Strength'].default_value = .25; bu.inputs['Distance'].default_value = .05; L(no.outputs[0], bu.inputs['Height']); L(bu.outputs[0], bs.inputs['Normal']); return m
G = gold(.2); WL = wood('Wand', (.045, .018, .007), (.2, .09, .034), (6, 6, .3)); FL = wood('Bodenholz', (.05, .02, .008), (.16, .07, .028), (7, .35, 1), .3, .4); TB = wood('Tisch', (.09, .035, .012), (.26, .115, .042), (.4, 1, 8), .35, .4); DK = wood('Dunkelholz', (.02, .008, .004), (.07, .03, .012), (1, 1, 5)); IR = mat('Eisen', (.02, .02, .022), .9, .4)
red = coat(mat('Rot', (.3, .012, .02), 0, .35)); cream = mat('Creme', (.78, .66, .46), 0, .6); green = mat('Gruen', (.01, .085, .04), 0, .4); black = mat('Schwarz', (.004, .003, .002), 0, .9)
def B(x0, y0, x1, y1, d, m, y=0, bev=.02):  # Kasten aus Pixel-Rechteck, Vorderseite bei Tiefe y
    a, b = P(x0, y0, y), P(x1, y1, y); return box(((a[0] + b[0]) / 2, y + d / 2, (a[2] + b[2]) / 2), (abs(b[0] - a[0]), d, abs(a[2] - b[2])), m, None, bev)
Y = 1.5; FZ = P(0, 735, Y)[2]  # Rückwand, Bodenhöhe
random.seed(5)
for i in range(16):  # Blockwand
    z = FZ + .3 + i * .6; c = cyl((0, Y + .22, z), .32, 22, WL, None, .01, (0, math.pi / 2, 0), 40); c.scale = (1, .8, 1)
for i in range(30): box(((i - 15) * .72, -5, FZ - .06), (.7, 16, .12), FL, None, .015)
box((0, Y - .02, FZ + .1), (22, .1, .22), DK, None, .02); box((0, Y - .4, P(0, 18, Y)[2]), (22, .5, .45), DK, None, .04)
for x in (-8.8, 8.8): box((x, Y - .2, 5), (.5, .5, 9), DK, None, .04)
# Teppich
rx, rz = S(420, -1.2), 0
for j, (r, m) in enumerate(((1, red), (.93, G), (.9, green), (.8, G), (.77, red))):
    c = cyl((0, -1.35, FZ + .008 + j * .004), rx * r, .01, mat('T' + str(j), m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3], 0, .95) if m is not G else mat('Tg', (.5, .3, .08), 0, .9), None, .001, v=96); c.scale.y = .27
# Fenster: 4 Scheiben, Berge, Schneefall
sk = bpy.data.materials.new('Himmel'); sk.use_nodes = True; nt = sk.node_tree; n = nt.nodes; n.clear(); q = [n.new('ShaderNode' + x) for x in ('OutputMaterial', 'Emission', 'ValToRGB', 'SeparateXYZ', 'TexCoord')]
nt.links.new(q[4].outputs['Generated'], q[3].inputs[0]); nt.links.new(q[3].outputs['Z'], q[2].inputs[0]); nt.links.new(q[2].outputs[0], q[1].inputs[0]); nt.links.new(q[1].outputs[0], q[0].inputs[0]); q[1].inputs[1].default_value = 1.3; q[2].color_ramp.elements[0].color = (.12, .24, .45, 1); q[2].color_ramp.elements[1].color = (.008, .025, .08, 1)
B(396, 116, 614, 354, .02, sk, Y - .16, .001)
def zz(pts, m, y): poly([(P(x, 0, y)[0], P(0, py, y)[2]) for x, py in pts], .01, m, None, (0, y, 0), .001)
zz([(396, 330), (440, 255), (468, 285), (512, 205), (548, 262), (575, 235), (614, 300), (614, 354), (396, 354)], emission('Berg', (.05, .1, .2), 1.2), Y - .175)
zz([(396, 325), (450, 312), (510, 326), (565, 308), (614, 322), (614, 354), (396, 354)], emission('SchneeH', (.5, .65, .9), 1), Y - .185)
fl = emission('Flocke', (.85, .93, 1), 2)
for i in range(70):
    x, _, _ = P(random.uniform(400, 610), 0, Y - .2); b = ball((x, Y - .2, 0), random.uniform(.008, .022), fl); a0, a1 = P(0, 118, Y - .2)[2], P(0, 350, Y - .2)[2]; ph = random.random(); c = random.choice((1, 1, 2)); b.driver_add('location', 2).driver.expression = f'{a0:.3f}-{a0 - a1:.3f}*((frame*{c}/{N}+{ph:.3f})%1)'; b.driver_add('location', 0).driver.expression = f'{x:.3f}+0.04*sin(frame*{W * random.choice((1, 2)):.5f}+{ph * 6:.2f})'
for r in ((383, 103, 627, 117), (383, 353, 627, 372), (383, 103, 397, 372), (613, 103, 627, 372), (500, 110, 510, 360), (390, 230, 620, 240)): B(*r, .22 if r[2] - r[0] > 200 or r[3] - r[1] > 255 else .16, DK, Y - .32)
B(372, 368, 638, 382, .45, DK, Y - .5)
# Adventskalender mit 24 Türchen
B(660, 120, 830, 370, .14, green, Y - .3); B(655, 115, 835, 375, .1, G, Y - .24)
def tx(t, px, py, h, m, y, ex=.004):
    p = P(px, py, y); c = text(t, p, S(h, y), ex, m); return c
tx('ADVENT', 745, 136, 19, G, Y - .32); star5 = (3, 8, 11, 17, 22)
for i in range(24):
    x, y0 = 672 + i % 4 * 37, 150 + i // 4 * 34; B(x, y0, x + 32, y0 + 29, .03, red, Y - .33, .008)
    if i + 1 in star5: st = star_mesh('s', S(12, Y), S(5.2, Y), .03); fin(st, mat('SternG', (1, .75, .3), 1, .2, (1, .65, .2), .5), None, False); st.location = P(x + 16, y0 + 15, Y - .35)
    else: tx(str(i + 1), x + 16, y0 + 15, 19, cream, Y - .335)
# Kuckucksuhr (Zeiger zeichnet die Webseite)
B(878, 150, 992, 320, .4, TB, Y - .6, .03); yy = Y - .72
for sg in (-1, 1):
    a = P(935 + sg * 42, 122, yy); b = box((a[0], yy + .25, a[2]), (S(105, yy), .62, .09), DK, None, .02); b.rotation_euler = (0, math.radians(sg * 42), 0)
poly([(P(x, 0, Y - .6)[0], P(0, y, Y - .6)[2]) for x, y in ((882, 152), (935, 100), (988, 152))], .3, TB, None, (0, Y - .45, 0), .01)
c = P(935, 205, Y - .62); cyl(c, S(48, Y - .62), .04, cream, None, .005, (math.pi / 2, 0, 0)); ring(c, S(50, Y - .62), .035, G, None, (math.pi / 2, 0, 0))
for i in range(12):
    a = i * math.tau / 12; r = S(40, Y - .62); box((c[0] + r * math.sin(a), Y - .645, c[2] + r * math.cos(a)), (.03, .01, .09), black, None, .002).rotation_euler = (0, a, 0)
a, b = P(935, 320, Y - .4), P(935, 425, Y - .4); cyl((a[0], a[1], (a[2] + b[2]) / 2), .018, a[2] - b[2], G); cyl(b, S(14, Y - .4), .04, G, None, .01, (math.pi / 2, 0, 0))
for dx in (-28, 28): a, b = P(935 + dx, 320, Y - .4), P(935 + dx, 385, Y - .4); cyl((a[0], a[1], (a[2] + b[2]) / 2), .01, a[2] - b[2], G); ball(b, .07, DK, None, (.7, .7, 1.7))
# Regal, Spieldose, Notenfetzen
B(1030, 330, 1210, 344, .7, DK, Y - .8); B(1060, 270, 1170, 330, .5, red, Y - .75, .03); B(1056, 264, 1174, 278, .54, G, Y - .77, .015); B(1074, 292, 1156, 316, .02, G, Y - .765, .008); q = B(1080, 336, 1120, 356, .01, cream, Y - .82, .001); q.rotation_euler = (0, math.radians(4), 0)
for sg in (1045, 1195): B(sg - 5, 344, sg + 5, 372, .4, DK, Y - .6)
# Kamin
st1 = mat('Stein', (.12, .07, .05), 0, .85); F = .35
for r in ((1240, 260, 1290, 735), (1510, 260, 1560, 735), (1290, 260, 1510, 500)): B(*r, 1.4, st1, F, .02)
B(1290, 500, 1510, 735, .05, mat('Russ', (.012, .008, .006), 0, .95), F + 1.1); B(1225, 238, 1575, 262, 1.7, TB, F - .3, .03); B(1240, 470, 1560, 498, 1.5, DK, F - .12, .02)
bm = [mat(f'Z{i}', c, 0, .8) for i, c in enumerate(((.3, .07, .035), (.24, .05, .028), (.36, .1, .05), (.2, .045, .03)))]
for i in range(24): x, y0 = 1262 + i % 6 * 46 + (10 if (i // 6) % 2 else 0), 280 + i // 6 * 46; B(x, y0, x + 42, y0 + 40, .12, random.choice(bm), F - .06, .02)
for side in (1244, 1514):
    for j in range(8): B(side, 505 + j * 29, side + 42, 530 + j * 29, .1, random.choice(bm), F - .04, .02)
hx, hy = 1262 + 46 + 21, 280 + 138 + 20; h = P(hx, hy, F - .12); ball(h, .06, IR); tube([h, (h[0], h[1] - .05, h[2] - .16), (h[0] + .08, h[1] - .05, h[2] - .24), (h[0] + .15, h[1] - .05, h[2] - .14)], .022, IR)
B(1225, 735, 1575, 748, 1.0, st1, F - .75, .03)
fx, fy, fz = P(1400, 715, F + .55); bark = wood('Rinde', (.02, .01, .006), (.1, .045, .02), (6, 6, .8), .9, 0); glut = emission('Glut', (1, .13, .015), 3)
for a, dy, dz in ((8, -.12, 0), (-10, .15, .02), (4, 0, .2)): cyl((fx, fy + dy, fz + dz), .12, 1.5, bark, None, .02, (0, math.pi / 2 + math.radians(a), math.radians(a)), 14)
for i in range(26): ball((fx + random.uniform(-.7, .7), fy + random.uniform(-.25, .2), fz - .08), random.uniform(.03, .08), glut)
FP = [(0, -.05), (.05, -.02), (.075, .05), (.06, .13), (.03, .22), (.012, .3), (0, .36)]
f1 = emission('F1', (1, .11, .006), 1.1); f2 = emission('F2', (1, .3, .025), 2.2)
for i in range(15):
    e = empty('Fl', (fx + random.uniform(-.6, .6) * (1 - .3 * (i % 2)), fy + random.uniform(-.12, .16), fz + .1)); z = random.uniform(1.9, 3.6) * (1.15 - abs(e.location.x - fx)); lathe([(x * z, y * z) for x, y in FP], f1, e, steps=16); lathe([(x * z * .55, y * z * .65) for x, y in FP], f2, e, (0, -.3, 0), 16)
    a, b, p = random.choice((5, 6, 7)), random.choice((9, 11, 13)), random.uniform(0, 6); e.driver_add('scale', 2).driver.expression = f'1+0.24*sin(frame*{W * a:.5f}+{p:.2f})+0.14*sin(frame*{W * b:.5f})'; e.driver_add('rotation_euler', 1).driver.expression = f'0.16*sin(frame*{W * (a - 2):.5f}+{p:.2f})'
sp = emission('Funke', (1, .45, .1), 12)
for i in range(26):
    x, ph = fx + random.uniform(-.5, .5), random.random(); b = ball((x, fy - .1, 0), random.uniform(.008, .016), sp); b.driver_add('location', 2).driver.expression = f'{fz:.3f}+1.75*((frame*{random.choice((1, 2, 3))}/{N}+{ph:.3f})%1)'; b.driver_add('location', 0).driver.expression = f'{x:.3f}+0.12*sin(frame*{W * 3:.5f}+{ph * 6:.2f})'
def pl(loc, e, col, r=.2, fli=None):
    l = bpy.data.lights.new('P', 'POINT'); l.energy = e; l.color = col; l.shadow_soft_size = r; q = bpy.data.objects.new('P', l); s.collection.objects.link(q); q.location = loc
    if fli: l.driver_add('energy').driver.expression = f'{e}*(1+0.13*sin(frame*{W * 7:.5f})+0.09*sin(frame*{W * 11:.5f}+1)+0.06*sin(frame*{W * 17:.5f}))'
pl((fx, fy - .5, fz + .6), 260, (1, .4, .12), .35, 1); pl((fx - .2, -1.6, fz + .9), 240, (1, .46, .17), .7, 1)
# Tanne mit genau 6 Goldkugeln und 5 Glocken, Spitze leer
ty = .1; tc_ = ty + .75; tx0 = P(185, 0, tc_)[0]; T0, T1 = P(0, 112, tc_)[2], P(0, 690, tc_)[2]; bmx = bmesh.new()
from mathutils import Vector
for i in range(15000):
    u = random.random() ** .55; tier = (u * 7) % 1; r = S(150, ty) * u * (.74 + .3 * tier) + .02; a = random.uniform(0, math.tau); z = T0 + (T1 - T0) * u; d = Vector((math.cos(a), math.sin(a), 0)); b = Vector((tx0, ty + .75, z)) + d * r * random.uniform(.55, .9); l = random.uniform(.16, .34) * (.5 + u * .7); tip = b + d * l + Vector((random.uniform(-.06, .06), random.uniform(-.06, .06), -l * random.uniform(.2, .55))); sd = Vector((-d.y, d.x, 0)) * .022; up = Vector((0, 0, .022))
    v = [bmx.verts.new(q) for q in (b + sd, b - sd, b + up, tip)]; bmx.faces.new((v[0], v[2], v[3])); bmx.faces.new((v[2], v[1], v[3])); bmx.faces.new((v[1], v[0], v[3]))
me = bpy.data.meshes.new('Tanne'); bmx.to_mesh(me); bmx.free(); t = bpy.data.objects.new('Tanne', me); s.collection.objects.link(t); ng = [mat('N1', (.012, .085, .03), 0, .6), mat('N2', (.02, .13, .045), 0, .6), mat('N3', (.008, .055, .028), 0, .6)]
for m in ng: me.materials.append(m)
for p in me.polygons: p.material_index = (p.index // 3) % 3
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=S(115, ty), depth=T0 - T1, location=(tx0, ty + .75, (T0 + T1) / 2)); fin(bpy.context.object, mat('Kern', (.004, .02, .008), 0, .9))
cyl((tx0, ty + .75, (T1 + FZ) / 2), .16, T1 - FZ + .3, bark); lathe([(0, FZ), (.42, FZ), (.5, FZ + .42), (.44, FZ + .42), (0, FZ + .36)], red, None, (tx0, ty + .75, 0))
def surf(px, py): u = (py - 112) / 578; r = 150 * u * .95; dx = px - 185; return ty + .75 - S(math.sqrt(max(0, r * r - dx * dx)), ty) - .24
for x, y in ((164, 318), (226, 405), (168, 482), (272, 606), (104, 566), (196, 592)): d = surf(x, y); c = P(x, y, d); ball(c, S(19, d), G); cyl((c[0], c[1], c[2] + S(21, d)), .03, .06, G)
br = mat('Messing', (.85, .5, .2), 1, .28)
for i in range(5):
    x, y = ((132, 650), (246, 528), (136, 418), (208, 316), (184, 212))[i]; d = surf(x, y) - .05; z = S(1, d); lathe([(17 * z, -15 * z), (15 * z, -11 * z), (12 * z, -2 * z), (10 * z, 9 * z), (5 * z, 15 * z), (0, 16 * z)], br, None, P(x, y, d)); p = P(x, y + 15, d); ball(p, 4 * z, IR); p = P(x, y - 19, d); ring(p, .05, .014, br, None, (math.pi / 2, 0, 0))
    for sg in (-1, 1): q = P(x + sg * 9, y - 20, d - .04); ball(q, .07, red, None, (1.5, .5, .8)).rotation_euler = (0, sg * .5, 0)
led = [emission(f'L{i}', (1, .55, .2), 7) for i in range(3)]
for i, m in enumerate(led): so = [x for x in m.node_tree.nodes if x.type == 'EMISSION'][0].inputs[1]; so.driver_add('default_value').driver.expression = f'8+5*sin(frame*{W * 2:.5f}+{i * 2.1})'
for i in range(120):
    u = .06 + .93 * i / 120; a = i * .47; r = S(150, ty) * u * .98 + .05
    if math.sin(a) < .25: ball((tx0 + r * math.cos(a), ty + .75 + r * math.sin(a) - .06, T0 + (T1 - T0) * u), .026, led[i % 3])
# Tisch mit Schublade, Buch, vier Kerzen (Flammen kommen von der Webseite)
B(695, 528, 1185, 552, 1.5, TB, -.55, .03); 
for x in (722, 1138): B(x, 552, x + 20, 748, .2, TB, -.45); B(x + 6, 552, x + 22, 738, .2, DK, .6)
B(715, 552, 1165, 588, .06, DK, -.4); B(860, 556, 1020, 597, .12, TB, -.5, .02); ball(P(940, 576, -.56), .06, G); B(937, 583, 943, 590, .01, black, -.51, .001)
wx = mat('Wachs', (.85, .72, .5), 0, .45)
for i, hh in enumerate((60, 85, 40, 100)): x, h = 760 + i * 52, hh * .9; y = -.1; a, b = P(x + 11, 528, y), P(x + 11, 528 - h, y); r = S(12, y); lathe([(0, 0), (r, 0), (r, b[2] - a[2] - .03), (r - .03, b[2] - a[2]), (0, b[2] - a[2] - .04)], wx, None, (a[0], y, a[2])); cyl((b[0], y, b[2] + .02), .01, .1, black); cyl((a[0], y, a[2] + .02), r + .06, .035, G, None, .01)
B(1000, 510, 1110, 528, .9, red, -.4, .015); B(1005, 503, 1107, 512, .84, cream, -.38, .008); B(1000, 498, 1110, 504, .9, red, -.4, .01)
# Truhe
yc = -.5; B(380, 672, 580, 755, 1.1, TB, yc, .03); a, b = P(380, 672, yc), P(580, 672, yc); c = cyl(((a[0] + b[0]) / 2, yc + .55, a[2]), .55, b[0] - a[0], TB, None, .02, (0, math.pi / 2, 0)); c.scale = (.62, 1, 1)
for x in (392, 556): B(x, 672, x + 13, 755, 1.14, IR, yc - .02, .01); p = P(x + 6, 672, yc); q = cyl((p[0], yc + .55, p[2]), .57, S(13, yc), IR, None, .01, (0, math.pi / 2, 0)); q.scale = (.62, 1, 1)
B(462, 668, 498, 704, .08, G, yc - .07, .02); ball(P(480, 688, yc - .09), .035, black)
# Goldener Koffer mit drei Schlössern
yk = -.95; go_ = coat(mat('KofferGold', (.95, .55, .16), 1, .26), .4); B(1010, 670, 1210, 782, .75, go_, yk, .07); B(1008, 706, 1212, 711, .77, DK, yk - .01, .01)
for x in (1022, 1186): B(x, 669, x + 12, 783, .78, DK, yk - .015, .015)
a, b, c, d = P(1080, 672, yk + .35), P(1084, 648, yk + .35), P(1136, 648, yk + .35), P(1140, 672, yk + .35); tube([a, b, c, d], .05, DK)
lk = mat('Schloss', (.32, .17, .05), 1, .3); q = P(1055, 735, yk - .03); st = star_mesh('L', S(16, yk), S(7, yk), .04); fin(st, lk, None, False); st.location = q; B(1082, 722, 1138, 750, .05, lk, yk - .04, .015); B(1146, 722, 1182, 750, .05, lk, yk - .04, .015)
for i in range(4): B(1086 + i * 13, 727, 1096 + i * 13, 745, .02, cream, yk - .05, .005)
for i in range(3): B(1150 + i * 10, 727, 1158 + i * 10, 745, .02, cream, yk - .05, .005)
# Girlande mit Lichtern an der Decke, Mondlicht, Grundlicht
gm = bmesh.new(); pts = []
for j in range(4):
    for i in range(40): u = i / 40; pts.append(((-8 + (j + u) * 4) * 1.02, Y - .75, P(0, 30, Y)[2] - .75 * math.sin(u * math.pi)))
for p in pts:
    for _ in range(26):
        a = random.uniform(0, math.tau); d = Vector((random.uniform(-.5, .5), math.cos(a), math.sin(a))) * random.uniform(.12, .24); sd = Vector((.014, 0, .01)); b = Vector(p); v = [gm.verts.new(q) for q in (b + sd, b - sd, b + d)]; gm.faces.new(v)
me = bpy.data.meshes.new('Gi'); gm.to_mesh(me); gm.free(); t = bpy.data.objects.new('Gi', me); s.collection.objects.link(t); me.materials.append(ng[1])
for i, p in enumerate(pts[::5]): ball((p[0], p[1] - .2, p[2] - .06), .04, led[i % 3])
for i in range(4): pl((-6 + i * 4, Y - 1.4, P(0, 90, Y)[2]), 38, (1, .62, .3), .5)
tg = empty('Ziel', (0, 0, 3.4)); light('Key', 'AREA', (-3, -7, 8.5), 520, (1, .74, .48), tg, 4); light('Fuell', 'AREA', (5, -8, 5), 170, (1, .7, .5), tg, 5)
a = light('Mond', 'AREA', (P(505, 0, Y)[0], Y - .5, P(0, 200, Y)[2]), 60, (.4, .6, 1), empty('MZ', (P(560, 0)[0], -3, FZ)), 2)
for q in bpy.data.objects:
    if q.type == 'LIGHT': q.visible_glossy = False
s.view_settings.exposure = .95; hdri('interior', .2, 40, (.01, .005, .003))
cam_ = bpy.data.objects.new('Kamera', bpy.data.cameras.new('K')); s.collection.objects.link(cam_); s.camera = cam_; cam_.location = (0, -D, 4.5); cam_.rotation_euler = (math.pi / 2, 0, 0); cam_.data.sensor_width = 36; cam_.data.lens = 36 * D / 16
go(o, 'hut')
