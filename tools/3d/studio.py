# Studio-Look für alle 3D-Szenen: HDRI-Spiegelungen, Bokeh, spiegelnder Boden, weiche Lichtstrahlen (Blender 5, Eevee).
import bpy, bmesh, math, os, sys, random, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C
from common import mat, emission, empty, light, text, star_mesh, key, particles, fcurves, OUT
FPS = 24

def opts():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    d = dict(x.split('=', 1) for x in a if '=' in x); d['flags'] = [x for x in a if '=' not in x]; return d

def start(name, frames):
    s = C.reset(frames, name); s.render.fps = FPS
    s.render.resolution_x, s.render.resolution_y = 1600, 900
    s.eevee.taa_render_samples = 20
    random.seed(24); return s

def hdri(name='interior', strength=1.0, rot=0, dark=(0.006, 0.002, 0.003)):
    """Mitgeliefertes Blender-HDRI nur für Spiegelungen/Licht, die Kamera sieht Dunkelheit."""
    f = glob.glob(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', name + '.*'))
    s = bpy.context.scene; w = bpy.data.worlds.new('W'); s.world = w; w.use_nodes = True; nt = w.node_tree; n = nt.nodes; n.clear()
    out, lp, mx = n.new('ShaderNodeOutputWorld'), n.new('ShaderNodeLightPath'), n.new('ShaderNodeMixShader')
    env, b1, b2 = n.new('ShaderNodeTexEnvironment'), n.new('ShaderNodeBackground'), n.new('ShaderNodeBackground')
    env.image = bpy.data.images.load(f[0]); b1.inputs[1].default_value = strength; b2.inputs[0].default_value = (*dark, 1)
    tc, mp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = math.radians(rot)
    L = nt.links.new
    L(tc.outputs['Generated'], mp.inputs[0]); L(mp.outputs[0], env.inputs[0]); L(env.outputs[0], b1.inputs[0])
    L(lp.outputs['Is Camera Ray'], mx.inputs[0]); L(b1.outputs[0], mx.inputs[1]); L(b2.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs[0])

def gold(r=0.16): return mat('Gold', (1.0, 0.62, 0.2), 1, r)
def coat(m, v=0.8):
    m.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = v; return m
def glass(col=(1, 1, 1), rough=0.0, ior=1.45, name='Glas'):
    m = mat(name, col, 0, rough); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = ior
    m.use_raytrace_refraction = True; return m

def clear(col, alpha, name, emit=0.0):
    """Durchsichtiges Glas ohne Lichtbrechung (man sieht, was dahinter ist)"""
    m = mat(name, col, 0, 0.02, col if emit else None, emit, alpha); m.surface_render_method = 'BLENDED'; return m

def fin(o, m, parent=None, smooth=True, bevel=0):
    o.data.materials.clear(); o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.limit_method = 'ANGLE'
        o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    if parent: o.parent = parent
    return o
def box(loc, dim, m, parent=None, bevel=0.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = dim
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fin(o, m, parent, True, bevel)
def cyl(loc, r, h, m, parent=None, bevel=0.0, rot=(0, 0, 0), v=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=v); return fin(bpy.context.object, m, parent, True, bevel or 0.004)
def ball(loc, r, m, parent=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24); o = bpy.context.object; o.scale = scale; return fin(o, m, parent)
def ring(loc, R, r, m, parent=None, rot=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=72, minor_segments=20); o = bpy.context.object; o.scale = scale; return fin(o, m, parent)
def lathe(prof, m, parent=None, loc=(0, 0, 0), steps=96, sub=0):
    bm = bmesh.new(); vs = [bm.verts.new((x, 0, z)) for x, z in prof]
    for a, b in zip(vs, vs[1:]): bm.edges.new((a, b))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=steps, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('L'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('L', me); bpy.context.scene.collection.objects.link(o); o.location = loc
    fin(o, m, parent)
    if sub: x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = sub
    return o
def poly(pts, depth, m, parent=None, loc=(0, 0, 0), bevel=0.02):
    """Umriss in x/z, Dicke in y"""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, -depth / 2, z)) for x, z in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in e['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.y += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('P'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('P', me); bpy.context.scene.collection.objects.link(o); o.location = loc; return fin(o, m, parent, False, bevel)
def tube(pts, r, m, parent=None, cyclic=False):
    cu = bpy.data.curves.new('T', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.resolution_u = 16
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 4; sp.use_cyclic_u = cyclic
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('T', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m); o.parent = parent; return o

def beam(loc, r1, r2, h, parent=None, col=(1, 0.72, 0.32), power=1.0):
    """Weicher Lichtstrahl: am Rand und nach oben durchsichtig"""
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=r1, radius2=r2, depth=h, location=(loc[0], loc[1], loc[2] + h / 2), end_fill_type='NOTHING'); o = bpy.context.object
    m = bpy.data.materials.new('Strahl'); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; n.clear(); L = nt.links.new
    out, add, em, tr = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeAddShader'), n.new('ShaderNodeEmission'), n.new('ShaderNodeBsdfTransparent')
    tc, sep, up, lw, inv, mul, st = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMath'), n.new('ShaderNodeLayerWeight'), n.new('ShaderNodeMath'), n.new('ShaderNodeMath'), n.new('ShaderNodeMath')
    lw.inputs[0].default_value = 0.5
    up.operation = 'SUBTRACT'; up.inputs[0].default_value = 1; up.use_clamp = True; p1 = n.new('ShaderNodeMath'); p1.operation = 'POWER'; p1.inputs[1].default_value = 2.0
    inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; p2 = n.new('ShaderNodeMath'); p2.operation = 'POWER'; p2.inputs[1].default_value = 2.2
    mul.operation = 'MULTIPLY'; st.operation = 'MULTIPLY'; st.inputs[1].default_value = power; em.inputs[0].default_value = (*col, 1)
    L(tc.outputs['Generated'], sep.inputs[0]); L(sep.outputs['Z'], up.inputs[1]); L(up.outputs[0], p1.inputs[0]); L(lw.outputs['Facing'], inv.inputs[1]); L(inv.outputs[0], p2.inputs[0])
    L(p1.outputs[0], mul.inputs[0]); L(p2.outputs[0], mul.inputs[1]); L(mul.outputs[0], st.inputs[0]); L(st.outputs[0], em.inputs[1]); L(em.outputs[0], add.inputs[0]); L(tr.outputs[0], add.inputs[1]); L(add.outputs[0], out.inputs[0])
    m.surface_render_method = 'BLENDED'; o.data.materials.append(m); o.visible_shadow = False
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o, st.inputs[1]
def kv(sock, f, v): sock.default_value = v; sock.keyframe_insert('default_value', frame=f)
def flame(loc, s, parent=None, energy=40):
    q = empty('Flamme', loc); q.parent = parent
    P = [(0, -.05), (.035, -.03), (.052, .02), (.045, .08), (.026, .15), (.01, .21), (0, .25)]
    o = lathe([(x * s, z * s) for x, z in P], emission('Fl1', (1, .3, .035), 3.2), q, steps=24); lathe([(x * s * .55, z * s * .62 - .012 * s) for x, z in P], emission('Fl2', (1, .62, .2), 9), q, (0, -.03 * s, 0), steps=24)
    ph = random.uniform(0, 6)
    q.driver_add('scale', 2).driver.expression = f'1+0.1*sin(frame*0.7+{ph:.2f})+0.07*sin(frame*1.9)'; q.driver_add('rotation_euler', 1).driver.expression = f'0.07*sin(frame*0.33+{ph:.2f})'
    l = bpy.data.lights.new('Fl', 'POINT'); l.color = (1, 0.6, 0.25); l.energy = energy; l.shadow_soft_size = 0.1; lo = bpy.data.objects.new('Fl', l); bpy.context.scene.collection.objects.link(lo); lo.location = (loc[0], loc[1], loc[2] + 0.12); lo.parent = parent
    l.driver_add('energy').driver.expression = f'{energy}*(1+0.12*sin(frame*1.1)+0.08*sin(frame*2.7))'; return o

def floor(col=(0.045, 0.006, 0.01), rough=0.18, radius=7): return C.floor(col, rough, 60, radius)
def bokeh(n=110, y=(7, 20), cols=((1, 0.6, 0.2), (1, 0.75, 0.4), (1, 0.2, 0.12), (0.25, 0.9, 0.4))):
    ms = [emission(f'Bo{i}', c, 9) for i, c in enumerate(cols)]
    for i in range(n):
        d = random.uniform(*y); bpy.ops.mesh.primitive_ico_sphere_add(radius=random.uniform(0.03, 0.07), subdivisions=2, location=(random.uniform(-1, 1) * d * 0.95, d, random.uniform(-0.5, d * 0.5)))
        o = bpy.context.object; o.data.materials.append(random.choices(ms, (5, 4, 2, 2))[0]); o.visible_shadow = False; o.visible_glossy = False
def dust(frames, n=260, col=(1, 0.75, 0.4), size=0.008):
    particles('Staub', (0, 0.5, -0.5), 9, [(col, 0, 7, size, 'ico')], n, -200, frames, 500, gravity=-0.004, brown=0.5, ang=0, normal=0.12)
def lights(z, k=1.0):
    t = empty('LZ', (0, 0, z))
    light('Key', 'AREA', (-3.5, -4.5, 5), 420 * k, (1, 0.84, 0.66), t, 2.5); light('RimR', 'AREA', (3.6, 3, 3.6), 620 * k, (1, 0.36, 0.2), t, 1.6); light('RimL', 'AREA', (-3.6, 3, 3), 420 * k, (0.5, 0.7, 1), t, 1.6)
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.data.type == 'AREA': o.visible_glossy = o.name.startswith('Key')
    return t
def cam(z, d0=9.2, d1=7.4, h=0.9, lens=45, fstop=1.1, shift=-0.085, frames=168, side=0.9):
    t = empty('Ziel', (0, 0, z)); c = C.camera((side, -d0, z + h), t, lens, fstop); c.data.shift_y = shift
    key(c, 'location', 1, (side, -d0, z + h * 1.5)); key(c, 'location', frames, (-side * 0.4, -d1, z + h * 0.6)); return c, t

def go(o, name):
    s = bpy.context.scene
    if 'frame' in o:
        for f in o['frame'].split(','):
            s.render.resolution_percentage = int(o.get('pct', 50)); s.frame_set(int(f)); s.render.filepath = os.path.join(OUT, 'pv', f'{name}_{int(f):03d}.jpg'); bpy.ops.render.render(write_still=True)
    else: bpy.ops.render.render(animation=True)
