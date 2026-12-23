# Gemeinsame Bausteine für die 3D-Animationen (Blender 5, Eevee). Wird von den Szenen-Skripten importiert.
import bpy, bmesh, math, os, sys

FONT = '/System/Library/Fonts/Supplemental/Georgia Bold.ttf'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'media', '3d-frames')


def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return {'preview': 'preview' in a, 'frame': next((int(x[6:]) for x in a if x.startswith('frame=')), None)}


def reset(frames, name):
    bpy.ops.wm.read_homefile(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'BLENDER_EEVEE'
    s.render.resolution_x, s.render.resolution_y, s.render.fps = 1280, 720, 30
    s.frame_start, s.frame_end = 1, frames
    try: s.eevee.taa_render_samples = 40
    except Exception: pass
    try: s.eevee.use_raytracing = True
    except Exception: pass
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - Punchy'
    except Exception: pass
    s.render.image_settings.file_format = 'JPEG'
    s.render.image_settings.quality = 93
    s.render.filepath = os.path.join(OUT, name, 'f_')
    return s


def mat(name, col, metal=0.0, rough=0.5, emit=None, strength=0.0, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = strength
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    return m


def emission(name, col, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes
    n.remove(n['Principled BSDF']); e = n.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = strength
    m.node_tree.links.new(e.outputs[0], n['Material Output'].inputs[0])
    return m


GOLD = lambda: mat('Gold', (1.0, 0.77, 0.34), 1, 0.12)


def world(dark=(0.008, 0.003, 0.004), lo=(0.12, 0.08, 0.06), hi=(1, 0.9, 0.72), strength=1.8):
    """Kamera sieht dunklen Hintergrund, Spiegelungen sehen warmes Licht -> Gold glänzt."""
    s = bpy.context.scene; w = bpy.data.worlds.new('W'); s.world = w; w.use_nodes = True
    nt = w.node_tree; n = nt.nodes
    for x in list(n):
        if x.type != 'OUTPUT_WORLD': n.remove(x)
    out = [x for x in n if x.type == 'OUTPUT_WORLD'][0]
    lp, mix = n.new('ShaderNodeLightPath'), n.new('ShaderNodeMixShader')
    d, env = n.new('ShaderNodeBackground'), n.new('ShaderNodeBackground')
    d.inputs[0].default_value = (*dark, 1); env.inputs[1].default_value = strength
    tc, sep, ramp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*lo, 1); ramp.color_ramp.elements[1].color = (*hi, 1); ramp.color_ramp.elements[0].position = 0.35
    L = nt.links
    L.new(tc.outputs['Generated'], sep.inputs[0]); L.new(sep.outputs['Z'], ramp.inputs[0]); L.new(ramp.outputs[0], env.inputs[0])
    L.new(lp.outputs['Is Camera Ray'], mix.inputs[0]); L.new(env.outputs[0], mix.inputs[1]); L.new(d.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])


def empty(name, loc):
    o = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(o); o.location = loc; return o


def camera(loc, target, lens=50, fstop=4.0):
    s = bpy.context.scene
    cam = bpy.data.objects.new('Kamera', bpy.data.cameras.new('Kamera')); s.collection.objects.link(cam); s.camera = cam
    cam.location = loc; cam.data.lens = lens
    c = cam.constraints.new('TRACK_TO'); c.target = target
    cam.data.dof.use_dof = True; cam.data.dof.focus_object = target; cam.data.dof.aperture_fstop = fstop
    return cam


def light(name, typ, loc, energy, col, target, size=1.0, spot=35):
    L = bpy.data.lights.new(name, typ); L.energy = energy; L.color = col
    if typ == 'AREA': L.size = size
    if typ == 'SPOT': L.spot_size = math.radians(spot); L.spot_blend = 0.6
    o = bpy.data.objects.new(name, L); bpy.context.scene.collection.objects.link(o); o.location = loc
    t = o.constraints.new('TRACK_TO'); t.target = target
    return o


def softboxes(target, boxes):
    """Leuchtflächen nur für Spiegelungen (Kamera sieht sie nicht)."""
    for i, (loc, col, st) in enumerate(boxes):
        bpy.ops.mesh.primitive_plane_add(size=3, location=loc); o = bpy.context.object; o.name = f'Softbox{i}'; o.scale = (0.4, 2.5, 1)
        t = o.constraints.new('TRACK_TO'); t.target = target; t.track_axis = 'TRACK_Z'; t.up_axis = 'UP_Y'
        o.data.materials.append(emission(f'SB{i}', col, st)); o.visible_camera = False; o.visible_shadow = False


def floor(col=(0.05, 0.008, 0.012), rough=0.2, size=60, radius=7.0):
    """Spiegelnder Boden, der weich ins Schwarze ausläuft (kein harter Horizont)."""
    bpy.ops.mesh.primitive_plane_add(size=size); f = bpy.context.object; f.name = 'Boden'
    m = mat('Boden', col, 0, rough); nt = m.node_tree; n = nt.nodes; b = n['Principled BSDF']
    tc, vm, mr, ramp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeVectorMath'), n.new('ShaderNodeMath'), n.new('ShaderNodeValToRGB')
    vm.operation = 'LENGTH'; mr.operation = 'DIVIDE'; mr.inputs[1].default_value = radius
    ramp.color_ramp.elements[0].color = (*col, 1); ramp.color_ramp.elements[1].color = (0, 0, 0, 1); ramp.color_ramp.elements[1].position = 1.0
    nt.links.new(tc.outputs['Object'], vm.inputs[0]); nt.links.new(vm.outputs['Value'], mr.inputs[0]); nt.links.new(mr.outputs[0], ramp.inputs[0]); nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
    # aussen in reines Schwarz überblenden – auch die Spiegelung, sonst sieht man einen hellen Horizont
    cl = n.new('ShaderNodeMath'); cl.operation = 'POWER'; cl.use_clamp = True; cl.inputs[1].default_value = 1.5
    nt.links.new(mr.outputs[0], cl.inputs[0])
    blk = n.new('ShaderNodeEmission'); blk.inputs[0].default_value = (0, 0, 0, 1)
    mx = n.new('ShaderNodeMixShader'); out = n['Material Output']
    nt.links.new(cl.outputs[0], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(blk.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    f.data.materials.append(m); return f


def particles(name, emitter_loc, emitter_size, pieces, count, start, end, life, gravity=0.12, brown=0.6, ang=8, size_rand=0.5, normal=0.0, emit_from='FACE'):
    """pieces: Liste von (Farbe, metallisch, Leuchten, Grösse, Form) – Form 'plane' oder 'ico'."""
    s = bpy.context.scene
    coll = bpy.data.collections.new(name); s.collection.children.link(coll)
    for i, (col, metal, glow, size, shape) in enumerate(pieces):
        if shape == 'ico':
            bpy.ops.mesh.primitive_ico_sphere_add(radius=size, subdivisions=1, location=(500 + i, 0, 0))
        else:
            bpy.ops.mesh.primitive_plane_add(size=size, location=(500 + i, 0, 0))
        o = bpy.context.object; o.name = f'{name}{i}'
        if shape == 'plane': o.scale = (1, 0.5, 1)
        o.data.materials.append(mat(f'{name}{i}', col, metal, 0.3, col, glow))
        for c0 in list(o.users_collection): c0.objects.unlink(o)
        coll.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=emitter_size, location=emitter_loc); em = bpy.context.object; em.name = name + 'Quelle'
    ps = em.modifiers.new('ps', 'PARTICLE_SYSTEM').particle_system.settings
    ps.count = count; ps.frame_start = start; ps.frame_end = end; ps.lifetime = life; ps.normal_factor = normal; ps.emit_from = emit_from
    ps.render_type = 'COLLECTION'; ps.instance_collection = coll; ps.use_collection_pick_random = True
    ps.particle_size = 1; ps.size_random = size_rand
    ps.use_rotations = True; ps.rotation_mode = 'NOR'; ps.phase_factor_random = 2; ps.rotation_factor_random = 1
    ps.angular_velocity_mode = 'RAND'; ps.angular_velocity_factor = ang
    ps.effector_weights.gravity = gravity; ps.brownian_factor = brown
    em.show_instancer_for_render = False; em.show_instancer_for_viewport = False
    coll.hide_render = False
    return em, ps


def text(body, loc, size, extrude, material, rot=(math.pi / 2, 0, 0), bevel=0.0, spacing=1.0):
    bpy.ops.object.text_add(location=loc, rotation=rot); t = bpy.context.object
    try: t.data.font = bpy.data.fonts.load(FONT, check_existing=True)
    except Exception: pass
    t.data.body = body; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.data.size = size; t.data.extrude = extrude
    t.data.bevel_depth = bevel; t.data.bevel_resolution = 3; t.data.space_character = spacing
    t.data.materials.append(material); return t


def star_mesh(name, r1=0.3, r2=0.13, depth=0.08):
    bm = bmesh.new(); pts = []
    for i in range(10):
        r = r1 if i % 2 == 0 else r2; a = math.pi / 2 + i * math.pi / 5
        pts.append(bm.verts.new((r * math.cos(a), 0, r * math.sin(a))))
    f = bm.faces.new(pts)
    c = bm.verts.new((0, -depth, 0)); c2 = bm.verts.new((0, depth, 0))  # spitzer 3D-Stern (Doppelpyramide)
    bmesh.ops.delete(bm, geom=[f], context='FACES_ONLY')
    for i in range(10):
        a, b = pts[i], pts[(i + 1) % 10]
        bm.faces.new((a, b, c)); bm.faces.new((b, a, c2))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def key(obj, path, frame, value, index=-1, interp=None):
    """Keyframe setzen; interp: 'LINEAR', 'BEZIER', 'BACK', 'ELASTIC' ..."""
    if index >= 0:
        getattr(obj, path)[index] = value
    else:
        setattr(obj, path, value)
    obj.keyframe_insert(path, index=index, frame=frame)
    if interp:
        for fc in fcurves(obj):
            if fc.data_path == path:
                for k in fc.keyframe_points:
                    if abs(k.co.x - frame) < 0.01:
                        k.interpolation = interp
                        if interp in ('BACK', 'ELASTIC', 'BOUNCE', 'EXPO', 'CUBIC', 'QUINT'): k.easing = 'EASE_OUT'


def fcurves(obj):
    ad = obj.animation_data
    if not ad or not ad.action: return []
    act = ad.action
    if hasattr(act, 'fcurves') and len(getattr(act, 'fcurves', [])):
        return list(act.fcurves)
    out = []
    try:  # Blender 5: geschichtete Aktionen
        for layer in act.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    out += list(bag.fcurves)
    except Exception: pass
    return out


def render(a):
    s = bpy.context.scene
    if a['preview']:
        s.eevee.taa_render_samples = 16
        s.render.resolution_percentage = 50
    if a['frame'] is not None:
        s.frame_set(a['frame']); s.render.filepath = os.path.join(OUT, 'preview_' + os.path.basename(os.path.dirname(s.render.filepath)) + f'_{a["frame"]}.jpg')
        bpy.ops.render.render(write_still=True)
    else:
        bpy.ops.render.render(animation=True)
