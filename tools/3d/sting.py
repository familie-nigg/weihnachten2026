# Kurzer Übergang für die Spielshow (2.5 s): goldener Stern rast mit Lichtring auf die Kamera zu, Blitz, Schwarz.
import sys, os, math, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

a = args(); s = reset(75, 'sting')
world(dark=(0.0, 0.0, 0.0), lo=(0.1, 0.05, 0.04), hi=(1, 0.88, 0.65))
ziel = empty('Ziel', (0, 0, 0))
star = star_mesh('Stern', 1.0, 0.42, 0.32); star.data.materials.append(mat('SternGold', (1, 0.78, 0.33), 1, 0.1, (1, 0.7, 0.25), 0.6))
star.rotation_euler = (math.pi / 2, 0, 0)
key(star, 'location', 1, (0, 60, 0)); key(star, 'location', 58, (0, -2.2, 0), -1, 'EXPO')
star.driver_add('rotation_euler', 1).driver.expression = 'frame/9*pi'
# Lichtringe, die nach aussen laufen
for i, f0 in enumerate((8, 22, 36, 50)):
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.006, location=(0, 8 - i * 1.5, 0), rotation=(math.pi / 2, 0, 0), major_segments=96, minor_segments=8)
    r = bpy.context.object; r.data.materials.append(emission(f'Ring{i}', (1, 0.8, 0.45), 10))
    key(r, 'scale', f0, (0.01, 0.01, 0.01)); key(r, 'scale', f0 + 22, (9, 9, 9), -1, 'QUAD')
# Lichtstreifen (Warp)
import random; random.seed(7)
for i in range(90):
    ang = random.uniform(0, math.tau); rad = random.uniform(2.5, 9)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.015, depth=random.uniform(4, 10), location=(rad * math.cos(ang), random.uniform(10, 60), rad * math.sin(ang)), rotation=(math.pi / 2, 0, 0), vertices=6)
    o = bpy.context.object; o.data.materials.append(emission(f'W{i}', random.choice([(1, 0.8, 0.4), (1, 0.95, 0.8), (1, 0.4, 0.3)]), 10))
    y0 = o.location.y; key(o, 'location', 1, y0, 1); key(o, 'location', 75, y0 - 70, 1, 'LINEAR')
cam = camera((0, -6, 0), ziel, 35, 8)
light('Key', 'AREA', (-3, -4, 3), 1200, (1, 0.9, 0.75), star, 3)
light('Rim', 'AREA', (3, -2, -2), 800, (1, 0.5, 0.35), star, 3)
softboxes(star, [((-4, -3, 2), (1, 0.9, 0.75), 14), ((4, -3, -1), (1, 0.85, 0.7), 12)])
# Blitz am Ende: Leuchtfläche vor der Kamera
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, -4.5, 0), rotation=(math.pi / 2, 0, 0)); fl = bpy.context.object
fm = emission('Blitz', (1, 0.9, 0.7), 20.0); nt = fm.node_tree; n = nt.nodes
tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); em = [x for x in n if x.type == 'EMISSION'][0]
nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], n['Material Output'].inputs[0])
try: fm.surface_render_method = 'BLENDED'
except Exception: pass
fl.data.materials.append(fm); fl.visible_shadow = False
for f, v in ((54, 0.0), (61, 1.0), (75, 1.0)):  # Blitz und danach weiss-gold (die Webseite blendet dann weich aus)
    mx.inputs[0].default_value = v; mx.inputs[0].keyframe_insert('default_value', frame=f)
render(a)
