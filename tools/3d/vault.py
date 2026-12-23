# Escape-Room geschafft: Tresorrad dreht, schwere Goldtür schwingt auf, Licht strömt heraus (4.5 s).
import sys, os, math, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

a = args(); s = reset(135, 'vault')
world(lo=(0.08, 0.06, 0.05))
gold = GOLD(); steel = mat('Stahl', (0.32, 0.3, 0.28), 1, 0.32); dark = mat('Wand', (0.012, 0.01, 0.012), 0.2, 0.5)
ziel = empty('Ziel', (0, 0, 1.6))
# Wand mit rundem Loch
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.35, 1.6)); w = bpy.context.object; w.scale = (12, 0.5, 8); w.data.materials.append(dark)
bpy.ops.mesh.primitive_cylinder_add(radius=1.55, depth=2, location=(0, 0.35, 1.6), rotation=(math.pi / 2, 0, 0), vertices=96); hole = bpy.context.object
bo = w.modifiers.new('loch', 'BOOLEAN'); bo.object = hole; bo.operation = 'DIFFERENCE'; hole.hide_render = True; hole.hide_viewport = True
bpy.ops.mesh.primitive_torus_add(major_radius=1.62, minor_radius=0.12, location=(0, 0.05, 1.6), rotation=(math.pi / 2, 0, 0), major_segments=96, minor_segments=16)
rim = bpy.context.object; rim.data.materials.append(gold); bpy.ops.object.shade_smooth()
# Licht hinter der Tür
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 1.2, 1.6), rotation=(math.pi / 2, 0, 0)); gl = bpy.context.object; gl.data.materials.append(emission('Schatz', (1, 0.62, 0.22), 0))
e = [x for x in gl.data.materials[0].node_tree.nodes if x.type == 'EMISSION'][0].inputs[1]
for f, v in ((55, 0.0), (85, 4.5)):
    e.default_value = v; e.keyframe_insert('default_value', frame=f)
pl = bpy.data.lights.new('Schatzlicht', 'AREA'); pl.size = 3; pl.color = (1, 0.8, 0.5)
plo = bpy.data.objects.new('Schatzlicht', pl); s.collection.objects.link(plo); plo.location = (0, 0.8, 1.6); plo.rotation_euler = (math.pi / 2, 0, 0)
pl.energy = 0; pl.keyframe_insert('energy', frame=55); pl.energy = 4000; pl.keyframe_insert('energy', frame=85)
# Tür (Scharnier links)
hinge = empty('Scharnier', (-1.5, 0, 1.6))
bpy.ops.mesh.primitive_cylinder_add(radius=1.5, depth=0.35, location=(1.5, -0.05, 0), rotation=(math.pi / 2, 0, 0), vertices=96); door = bpy.context.object
door.data.materials.append(steel); door.parent = hinge; dv = door.modifiers.new('bev', 'BEVEL'); dv.width = 0.05; dv.segments = 3
for r in (1.25, 0.95):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.035, location=(1.5, -0.24, 0), rotation=(math.pi / 2, 0, 0), major_segments=96, minor_segments=10)
    t = bpy.context.object; t.data.materials.append(gold); bpy.ops.object.shade_smooth(); t.parent = hinge
for i in range(8):  # Bolzen
    an = i * math.tau / 8
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(1.5 + 1.1 * math.cos(an), -0.24, 1.1 * math.sin(an))); b = bpy.context.object; b.data.materials.append(gold); b.parent = hinge
wheel = empty('Rad', (1.5, -0.45, 0)); wheel.parent = hinge
bpy.ops.mesh.primitive_torus_add(major_radius=0.55, minor_radius=0.05, rotation=(math.pi / 2, 0, 0), major_segments=64, minor_segments=12); wr = bpy.context.object; wr.data.materials.append(gold); bpy.ops.object.shade_smooth(); wr.parent = wheel
bpy.ops.mesh.primitive_cylinder_add(radius=0.14, depth=0.25, rotation=(math.pi / 2, 0, 0)); hub = bpy.context.object; hub.data.materials.append(gold); hub.parent = wheel
for i in range(3):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=1.1, rotation=(math.pi / 2, 0, 0)); sp = bpy.context.object; sp.rotation_euler = (0, i * math.pi / 3, 0); sp.data.materials.append(gold); sp.parent = wheel
    sp.rotation_mode = 'XYZ'; sp.rotation_euler = (0, i * math.pi / 3 + math.pi / 2, 0)
key(wheel, 'rotation_euler', 8, 0, 1); key(wheel, 'rotation_euler', 45, math.radians(540), 1, 'QUAD')
key(hinge, 'rotation_euler', 48, 0, 2); key(hinge, 'rotation_euler', 100, math.radians(-105), 2, 'BACK')
floor((0.04, 0.03, 0.03), 0.25, 60, 6)
cam = camera((0.6, -6.5, 1.8), ziel, 40, 3.5)
key(cam, 'location', 1, (0.8, -7.2, 1.7)); key(cam, 'location', 135, (0.0, -4.2, 1.65))
light('Key', 'AREA', (-3, -4, 4), 900, (1, 0.88, 0.7), ziel, 3)
light('Rim', 'AREA', (3.5, -2, 3.5), 600, (0.6, 0.75, 1), ziel, 2)
softboxes(ziel, [((-4, -3, 3), (1, 0.9, 0.75), 10), ((4, -3, 3.5), (1, 0.85, 0.7), 9), ((0, -4, 5), (1, 1, 1), 5)])
em_, ps = particles('Staub', (0, 0.6, 1.6), 2.6, [((1, 0.85, 0.5), 1, 6, 0.02, 'ico'), ((1, 0.95, 0.75), 1, 8, 0.014, 'ico')], 700, 70, 120, 80, gravity=0.0, brown=1.2, ang=0, normal=1.4)
em_.rotation_euler = (math.pi / 2, 0, 0)
render(a)
