# Geschenk, das aufspringt: Deckel fliegt weg, goldenes Licht und Funken, ein Stern steigt auf (4 s) – für die Bescherung.
import sys, os, math, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

a = args(); s = reset(120, 'gift')
world(lo=(0.1, 0.05, 0.05))
gold = GOLD(); red = mat('Papier', (0.55, 0.02, 0.04), 0.0, 0.35)
red.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.6
ziel = empty('Ziel', (0, 0, 0.9))

box = empty('Box', (0, 0, 0))
bpy.ops.mesh.primitive_cube_add(size=1.2, location=(0, 0, 0.6)); body = bpy.context.object; body.data.materials.append(red)
body.modifiers.new('bev', 'BEVEL').width = 0.02
for sx, sy in ((0.16, 1.22), (1.22, 0.16)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.6)); r = bpy.context.object; r.scale = (sx, sy, 1.205); r.data.materials.append(gold); r.parent = box
body.parent = box
lid = empty('Deckel', (0, 0, 1.2)); lid.parent = box
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.1)); L = bpy.context.object; L.scale = (1.3, 1.3, 0.22); L.data.materials.append(red); L.parent = lid
L.modifiers.new('bev', 'BEVEL').width = 0.02
for sx, sy in ((0.17, 1.32), (1.32, 0.17)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.1)); r = bpy.context.object; r.scale = (sx, sy, 0.225); r.data.materials.append(gold); r.parent = lid
for ang in (math.radians(35), math.radians(-35)):  # Masche aus zwei Schlaufen
    bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.06, location=(0, 0, 0.36), rotation=(math.pi / 2, ang, 0), major_segments=40, minor_segments=12)
    t = bpy.context.object; t.scale = (1, 1, 0.55); t.data.materials.append(gold); bpy.ops.object.shade_smooth(); t.parent = lid
    t.location = (0.2 * math.copysign(1, ang), 0, 0.36)

# Animation: drehen, zittern, aufspringen
key(box, 'rotation_euler', 1, math.radians(-25), 2); key(box, 'rotation_euler', 120, math.radians(20), 2)
for f, dz in ((18, 0), (22, 0.05), (25, 0), (28, 0.08), (31, 0), (33, 0.1), (36, 0)):
    key(box, 'location', f, dz, 2)
for f, ang in ((18, 0), (22, 4), (25, -4), (28, 6), (31, -6), (33, 3), (36, 0)):
    key(box, 'rotation_euler', f, math.radians(ang), 1)
key(lid, 'location', 36, 1.2, 2); key(lid, 'location', 62, 5.2, 2, 'QUAD')
key(lid, 'location', 36, 0.0, 0); key(lid, 'location', 62, 1.8, 0)
key(lid, 'rotation_euler', 36, 0, 1); key(lid, 'rotation_euler', 62, math.radians(-160), 1)

# Lichtstrahl aus der Schachtel
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.5, radius2=1.6, depth=5, location=(0, 0, 3.7)); beam = bpy.context.object
bm = emission('Strahl', (1, 0.75, 0.35), 2.0); nt = bm.node_tree; n = nt.nodes
tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.35
em = [x for x in n if x.type == 'EMISSION'][0]
nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], n['Material Output'].inputs[0])
try: bm.surface_render_method = 'BLENDED'
except Exception: pass
beam.data.materials.append(bm); beam.visible_shadow = False
key(beam, 'scale', 1, (0.001, 0.001, 0.001)); key(beam, 'scale', 37, (0.001, 0.001, 0.001)); key(beam, 'scale', 48, (1, 1, 1), -1, 'BACK')

# Goldstern steigt auf
star = star_mesh('Stern', 0.45, 0.2, 0.14); star.data.materials.append(mat('SternGold', (1, 0.8, 0.35), 1, 0.12, (1, 0.7, 0.25), 1.5))
key(star, 'location', 38, (0, 0, 0.7)); key(star, 'location', 80, (0, 0, 2.4), -1, 'BACK')
key(star, 'scale', 38, (0.1, 0.1, 0.1)); key(star, 'scale', 70, (1, 1, 1), -1, 'BACK')
star.driver_add('rotation_euler', 2).driver.expression = 'max(0,frame-38)/30*pi'
pl = bpy.data.lights.new('SternLicht', 'POINT'); pl.color = (1, 0.8, 0.45); pl.shadow_soft_size = 0.5
plo = bpy.data.objects.new('SternLicht', pl); s.collection.objects.link(plo); plo.parent = star
pl.energy = 0; pl.keyframe_insert('energy', frame=37); pl.energy = 1500; pl.keyframe_insert('energy', frame=50)

floor(radius=5.0)
cam = camera((0, -7, 2.2), ziel, 45, 3.2)
key(cam, 'location', 1, (0, -7.4, 2.0)); key(cam, 'location', 120, (0, -5.6, 2.6))
key(ziel, 'location', 1, (0, 0, 0.8)); key(ziel, 'location', 120, (0, 0, 1.6))
light('Key', 'AREA', (-3, -4, 5), 700, (1, 0.85, 0.65), ziel, 3)
light('Rim', 'AREA', (3, 3, 4), 700, (1, 0.5, 0.4), ziel, 2)
light('Fill', 'AREA', (-3, 3, 3), 300, (0.5, 0.8, 1), ziel, 2)
softboxes(ziel, [((-4, -2, 3), (1, 0.9, 0.75), 10), ((4, -2, 3.5), (1, 0.85, 0.7), 9), ((0, 4, 4), (1, 0.6, 0.4), 6)])
# Funkenregen nach oben
em_, ps = particles('Funken', (0, 0, 1.15), 1.0, [((1, 0.8, 0.35), 1, 6, 0.025, 'ico'), ((1, 0.95, 0.7), 1, 8, 0.018, 'ico'), ((1, 0.55, 0.2), 1, 5, 0.03, 'ico')], 900, 37, 47, 70, gravity=0.35, brown=0.4, ang=0, size_rand=0.6, normal=5.5)
ps.factor_random = 2.5
render(a)
