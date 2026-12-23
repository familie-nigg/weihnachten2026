# Goldener Pokal mit Konfetti – Endlos-Schleife (6 s) für die Siegerehrung.
# blender -b --python tools/3d/trophy.py -- [preview] [frame=N]
import sys, os, math, bpy, bmesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

a = args(); s = reset(180, 'trophy')
s.frame_start, s.frame_end = 151, 330  # Konfetti läuft schon, wenn die Aufnahme beginnt
world()
gold = GOLD(); black = mat('Marmor', (0.02, 0.02, 0.025), 0, 0.15)
ziel = empty('Ziel', (0, 0, 1.55))

prof = [(0, 0), (0.55, 0), (0.55, 0.08), (0.18, 0.14), (0.12, 0.22), (0.1, 0.5), (0.16, 0.62), (0.12, 0.7), (0.35, 0.8), (0.62, 1.05), (0.78, 1.45), (0.82, 1.85), (0.78, 1.86), (0.72, 1.5), (0.58, 1.1), (0.3, 0.86), (0, 0.84)]
bm = bmesh.new(); vs = [bm.verts.new((x, 0, z)) for x, z in prof]
for i in range(len(vs) - 1): bm.edges.new((vs[i], vs[i + 1]))
bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=96, use_duplicate=False)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
me = bpy.data.meshes.new('Pokal'); bm.to_mesh(me); bm.free()
cup = bpy.data.objects.new('Pokal', me); s.collection.objects.link(cup); cup.data.materials.append(gold)
for p in me.polygons: p.use_smooth = True
sb = cup.modifiers.new('glatt', 'SUBSURF'); sb.levels = sb.render_levels = 2
cup.location.z = 0.6
for side in (-1, 1):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.045, rotation=(math.pi / 2, 0, 0), major_segments=48, minor_segments=16)
    h = bpy.context.object; h.data.materials.append(gold); bpy.ops.object.shade_smooth(); h.parent = cup; h.location = (side * 0.82, 0, 1.35)
star = star_mesh('Stern', 0.32, 0.14, 0.1); star.data.materials.append(mat('SternGlow', (1, 0.8, 0.35), 1, 0.15, (1, 0.7, 0.25), 1.2))
star.parent = cup; star.location = (0, 0, 2.25)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.3)); b = bpy.context.object; b.scale = (1.3, 1.3, 0.6); b.data.materials.append(black)
bv = b.modifiers.new('bev', 'BEVEL'); bv.width = 0.04; bv.segments = 4
t = text('SIEGER 2026', (0, -0.652, 0.3), 0.19, 0.01, gold)
turn = empty('Drehen', (0, 0, 0))
for o in (cup, b, t): o.parent = turn
turn.driver_add('rotation_euler', 2).driver.expression = '(frame-151)/180*2*pi'
star.driver_add('rotation_euler', 2).driver.expression = '(frame-151)/90*2*pi'  # Stern dreht doppelt so schnell

floor(radius=5.0)
camera((0, -8.5, 2.6), ziel, 50, 4)
light('Key', 'AREA', (-3, -4, 5), 700, (1, 0.85, 0.65), ziel, 3)
light('RimRot', 'AREA', (3.5, 3, 4), 600, (1, 0.3, 0.25), ziel, 2)
light('RimGruen', 'AREA', (-3.5, 3, 4), 400, (0.4, 1, 0.6), ziel, 2)
light('Spot', 'SPOT', (0, -1, 7), 2500, (1, 0.9, 0.7), ziel)
softboxes(ziel, [((-4, -2, 3), (1, 0.9, 0.75), 12), ((4, -2, 3.5), (1, 0.85, 0.7), 10), ((0, 4, 4), (1, 0.4, 0.3), 8), ((0, -4, 6), (1, 1, 1), 6)])
C = [(1, 0.75, 0.2), (0.9, 0.1, 0.15), (0.1, 0.6, 0.25), (1, 1, 1), (0.95, 0.85, 0.6)]
particles('Konfetti', (0, 0, 5.5), 9, [(c, 0.8 if i in (0, 4) else 0, 0.4, 0.06, 'plane') for i, c in enumerate(C)], 2600, 1, 330, 170)
render(a)
