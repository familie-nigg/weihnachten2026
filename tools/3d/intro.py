# 3D-Eröffnung: goldene Schrift «CHRISTMAS EXPERIENCE 2026» klappt auf, Schnee fällt, ein Stern fliegt ein (8 s).
import sys, os, math, random, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

a = args(); s = reset(240, 'intro')
s.frame_start, s.frame_end = 121, 360  # Schnee fällt schon, wenn das Bild beginnt
O = 120
world(dark=(0.004, 0.006, 0.012), lo=(0.35, 0.22, 0.1), hi=(1, 0.9, 0.72), strength=2.0)  # Spiegelungen: warmes Gold
gold = GOLD(); gold.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.16; ziel = empty('Ziel', (0, 0, 2.1))

def line(txt, z, size, f0, depth=0.12):
    piv = empty('L_' + txt, (0, 0, z))
    t = text(txt, (0, 0, 0), size, depth, gold, bevel=0.012, spacing=1.08); t.parent = piv
    key(piv, 'rotation_euler', O + f0, math.radians(-95), 0); key(piv, 'rotation_euler', O + f0 + 28, 0, 0, 'BACK')
    key(piv, 'location', O + f0, z - 0.8, 2); key(piv, 'location', O + f0 + 28, z, 2, 'BACK')
    key(piv, 'scale', O + f0 - 1, (0, 0, 0)); key(piv, 'scale', O + f0, (1, 1, 1))
    return piv

line('CHRISTMAS', 3.55, 0.95, 12)
line('EXPERIENCE', 2.5, 0.95, 26)
y = line('2026', 1.2, 1.25, 46, 0.2)
fam = text('FAMILIE NIGG  ·  24. DEZEMBER', (0, 0, 0.25), 0.26, 0.02, mat('Creme', (1, 0.93, 0.8), 0.6, 0.3, (1, 0.9, 0.7), 0.3), spacing=1.25)
key(fam, 'scale', O + 79, (0, 0, 0)); key(fam, 'scale', O + 80, (0.001, 1, 1)); key(fam, 'scale', O + 100, (1, 1, 1), -1, 'BACK')

# Stern fliegt aus der Tiefe über die Schrift
star = star_mesh('Stern', 0.5, 0.22, 0.16); star.data.materials.append(mat('SternGold', (1, 0.82, 0.4), 1, 0.1, (1, 0.75, 0.3), 3))
key(star, 'location', O + 60, (6, 25, 6)); key(star, 'location', O + 110, (0, 0, 4.45), -1, 'BACK')
star.driver_add('rotation_euler', 2).driver.expression = '(frame)/20*pi'
pl = bpy.data.lights.new('SternLicht', 'POINT'); pl.color = (1, 0.8, 0.5); pl.energy = 800
plo = bpy.data.objects.new('SternLicht', pl); s.collection.objects.link(plo); plo.parent = star

# Lichterketten-Bokeh im Hintergrund
random.seed(24)
for i in range(70):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(0.05, 0.12), location=(random.uniform(-16, 16), random.uniform(10, 22), random.uniform(-3, 9)), segments=12, ring_count=8)
    o = bpy.context.object; c = random.choice([(1, 0.75, 0.35), (1, 0.85, 0.6), (1, 0.3, 0.25), (0.4, 1, 0.5)])
    o.data.materials.append(emission(f'B{i}', c, random.uniform(4, 12)))
    o.visible_shadow = False

cam = camera((0, -12, 1.3), ziel, 40, 2.4)
key(cam, 'location', O + 1, (-1.2, -11.8, 1.5)); key(cam, 'location', O + 240, (0.6, -8.8, 2.3))
light('Key', 'AREA', (-4, -6, 7), 2200, (1, 0.88, 0.7), ziel, 4)
light('Rim', 'AREA', (5, 3, 4), 900, (0.6, 0.75, 1), ziel, 3)
light('Rot', 'AREA', (-5, 3, 3), 700, (1, 0.3, 0.25), ziel, 3)
softboxes(ziel, [((-6, -4, 4), (1, 0.9, 0.75), 30), ((6, -4, 4), (1, 0.85, 0.7), 26), ((0, -6, 7), (1, 1, 1), 16), ((0, -7, 0.5), (1, 0.8, 0.5), 14)])
# grosse warme Leuchtwand hinter der Kamera: die Vorderseiten der Buchstaben spiegeln Gold statt Braun
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -24, 3), rotation=(math.pi / 2, 0, 0)); bw = bpy.context.object; bw.scale = (40, 14, 1)
bw.data.materials.append(emission('Wand', (1, 0.82, 0.55), 2.2)); bw.visible_camera = False; bw.visible_shadow = False
for o in bpy.data.objects:
    if o.type == 'LIGHT': o.visible_glossy = False  # keine Lampen-Rechtecke im spiegelnden Boden
particles('Schnee', (0, 2, 9), 34, [((1, 1, 1), 0, 1.2, 0.03, 'ico'), ((0.9, 0.95, 1), 0, 1.0, 0.02, 'ico')], 6000, 1, 360, 260, gravity=0.06, brown=0.4, ang=0, size_rand=0.7)
render(a)
