# 3D-Ankündigung je Programmpunkt (7 s). blender -b --python tools/3d/items.py -- obj=apero [frame=130]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
o = opts(); N = 168; name = o['obj']; s = start('item_' + name, N)
G = gold(); R = empty('Root', (0, 0, 0)); Z = 1.0; HD = ('interior', 1.1, 40); spin = (-75, 12); FL = dict()
red = coat(mat('Rot', (0.42, 0.012, 0.02), 0, 0.3)); cream = mat('Creme', (0.85, 0.72, 0.52), 0, 0.55); white = coat(mat('Weiss', (0.9, 0.87, 0.8), 0, 0.25)); green = coat(mat('Gruen', (0.01, 0.16, 0.06), 0, 0.3)); dark = coat(mat('Dunkel', (0.03, 0.02, 0.02), 0, 0.25))

def envelope(p, open_=False):
    box((0, 0, 0), (2.5, 0.12, 1.6), cream, p, 0.02)
    f = poly([(-1.25, 0.8), (1.25, 0.8), (0, -0.22)], 0.05, mat('Klappe', (0.78, 0.63, 0.42), 0, 0.55), p, (0, -0.095, 0), 0.015)
    for x in (-1, 1): tube([(x * 1.2, -0.075, -0.75), (x * 0.6, -0.075, -0.28), (x * 0.08, -0.075, 0.1)], 0.008, G, p)
    q = empty('Siegel', (0, -0.14, -0.16)); q.parent = p
    lathe([(0, 0.05), (0.2, 0.05), (0.23, 0.075), (0.3, 0.07), (0.33, 0.03), (0.32, 0)], red, q).rotation_euler = (math.pi / 2, 0, 0)
    st = star_mesh('S', 0.17, 0.075, 0.05); fin(st, G, q, False); st.location = (0, -0.055, 0); return q

if name == 'missions':
    p = empty('E', (0, 0, 1.15)); p.parent = R; p.rotation_euler = (math.radians(-9), 0, 0); envelope(p); spin = (-120, 10)
    p.driver_add('location', 2).driver.expression = '1.15+0.06*sin(frame*0.075)'
elif name == 'reveal':
    p = empty('E', (-0.25, 0.25, 1.05)); p.parent = R; p.rotation_euler = (math.radians(-9), math.radians(6), 0); envelope(p)
    m = empty('Lupe', (0.55, -0.75, 0.95)); m.parent = R; m.rotation_euler = (0, math.radians(-38), 0)
    ring((0, 0, 0.35), 0.52, 0.06, G, m, (math.pi / 2, 0, 0)); cyl((0, 0, -0.32), 0.05, 0.25, G, m); lathe([(0, -1.2), (0.09, -1.18), (0.1, -0.9), (0.075, -0.5), (0.085, -0.42), (0, -0.4)], red, m)
    ball((0, 0, 0.35), 0.5, glass(ior=1.25), m, (1, 0.12, 1)); m.driver_add('location', 0).driver.expression = '0.5+0.35*sin(frame*0.05)'; spin = (-70, 8)
elif name in ('netflix',):
    bx = empty('B', (0, 0, 0)); bx.parent = R
    for i in range(28):  # gestreifter Becher
        a0, a1 = i * math.tau / 28, (i + 1) * math.tau / 28; bm = bmesh.new()
        v = [bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, a, z in ((0.55, a0, 0), (0.55, a1, 0), (0.82, a1, 1.5), (0.82, a0, 1.5))]; bm.faces.new(v)
        me = bpy.data.meshes.new('St'); bm.to_mesh(me); bm.free(); q = bpy.data.objects.new('St', me); s.collection.objects.link(q); fin(q, red if i % 2 else white, bx, False); q.modifiers.new('so', 'SOLIDIFY').thickness = 0.02
    ring((0, 0, 1.5), 0.83, 0.035, G, bx); pop = [mat(f'Pop{i}', c, 0, 0.6) for i, c in enumerate(((0.95, 0.8, 0.45), (1, 0.9, 0.68), (0.95, 0.66, 0.22)))]
    def kern(l, p, k=1):
        e = empty('K', l); e.parent = p; mm = random.choice(pop)
        for _ in range(5): ball([random.uniform(-0.07, 0.07) * k for _ in range(3)], random.uniform(0.055, 0.085) * k, mm, e)
        return e
    for i in range(95):
        a = random.uniform(0, math.tau); r = 0.76 * math.sqrt(random.random()); kern((r * math.cos(a), r * math.sin(a), 1.5 + 0.36 * (1 - (r / 0.8) ** 2) + random.uniform(-0.05, 0.04)), bx)
    for i in range(22):  # hüpfendes Popcorn
        a = random.uniform(0, math.tau); r = random.uniform(0.2, 1.4); e = kern((0, 0, 0), R, 1.1); t0 = random.uniform(5, 110); vv = random.uniform(1.4, 2.0)
        for k, ax in enumerate((math.cos(a), math.sin(a))): e.driver_add('location', k).driver.expression = f'{ax * r:.3f}*max(0,(frame-{t0:.1f})/24)'
        e.driver_add('location', 2).driver.expression = f'max(0.08,1.45+{vv * 1.6:.2f}*max(0,(frame-{t0:.1f})/24)-2.6*max(0,(frame-{t0:.1f})/24)**2)'
        e.driver_add('rotation_euler', 0).driver.expression = f'frame*{random.uniform(-.2, .2):.2f}'
elif name == 'apero':
    gl = clear((.9, .95, 1), .16, 'Glas'); wine = clear((1, .55, .12), .55, 'Sekt', .55); bub = emission('Bl', (1, 0.85, 0.55), 2.5)
    for sg in (-1, 1):
        e = empty('Glas', (sg * 0.55, 0, 0)); e.parent = R
        lathe([(0, 0), (0.42, 0), (0.42, 0.02), (0.06, 0.06), (0.035, 0.12), (0.035, 0.85), (0.08, 0.93), (0.2, 1.1), (0.27, 1.45), (0.27, 1.8), (0.235, 2.15), (0.22, 2.15), (0.25, 1.8), (0.25, 1.45), (0.18, 1.13), (0, 0.99)], gl, e)
        lathe([(0, 1.0), (0.17, 1.13), (0.243, 1.45), (0.245, 1.78), (0, 1.78)], wine, e); ring((0, 0, 2.15), 0.228, 0.012, G, e)
        for i in range(46):
            b = ball((random.uniform(-.13, .13), random.uniform(-.13, .13), 0), random.uniform(0.008, 0.018), bub, e); b.driver_add('location', 2).driver.expression = f'1.08+0.68*((frame*{random.uniform(.008, .016):.4f}+{random.random():.3f})%1)'
        key(e, 'rotation_euler', 40, 0, 1); key(e, 'rotation_euler', 62, math.radians(-sg * 11), 1, 'BACK'); key(e, 'location', 40, sg * 0.62, 0); key(e, 'location', 62, sg * 0.64, 0); key(e, 'location', 40, 0, 2); key(e, 'location', 62, .12, 2)
    particles('Fun', (0, 0, 2.1), 0.1, [((1, 0.75, 0.35), 0, 12, 0.014, 'ico')], 160, 54, 57, 45, gravity=0.5, brown=0.4, ang=0, normal=2.2)[1].factor_random = 1.8
    spin = (-60, 8); Z = 1.1; HD = ('interior', 1.5, 40)
elif name == 'fondue':
    cop = mat('Kupfer', (0.95, 0.36, 0.17), 1, 0.2); lathe([(0, .82), (.7, .82), (.86, .92), (.9, 1.2), (.88, 1.5), (.94, 1.54), (.92, 1.57), (.84, 1.52), (.84, 1.2), (.78, .95), (0, .9)], cop, R)
    lathe([(0, 1.42), (.84, 1.42)], coat(mat('Bruehe', (0.35, 0.11, 0.02), 0, 0.08)), R)
    for a in range(3):
        t = a * math.tau / 3 + 0.5; tube([(1.05 * math.cos(t), 1.05 * math.sin(t), 0.02), (.95 * math.cos(t), .95 * math.sin(t), .5), (.8 * math.cos(t), .8 * math.sin(t), .86)], 0.03, G, R)
    ring((0, 0, .8), .78, .03, G, R); lathe([(0, .05), (.34, .05), (.36, .1), (.36, .28), (.3, .32), (0, .32)], G, R)
    for i in range(7):
        a = i * math.tau / 7; flame((.2 * math.cos(a), .2 * math.sin(a), .45), 1.5, R, 5)
    flame((0, 0, .48), 2, R, 60)
    for i in range(6):  # Gabeln mit Farbknopf
        a = i * math.tau / 6 + .3; c, d = math.cos(a), math.sin(a); tube([(c * .45, d * .45, 1.35), (c * .9, d * .9, 1.75), (c * 1.5, d * 1.5, 2.28)], .016, mat('Stahl', (.8, .8, .82), 1, .15), R)
        ball((c * 1.5, d * 1.5, 2.28), .06, coat(mat(f'Kn{i}', [(.8, .02, .03), (.02, .4, .1), (.9, .5, .03), (.03, .12, .6), (.8, .8, .75), (.4, .03, .4)][i], 0, .25)), R)
    for i in range(26):
        a = random.uniform(0, 6.28); r = random.uniform(0, .7); b = ball((r * math.cos(a), r * math.sin(a), 1.42), random.uniform(.02, .05), glass((1, .7, .4), name='Blase'), R); b.driver_add('scale', 2).driver.expression = f'0.2+abs(sin(frame*{random.uniform(.05, .12):.3f}+{random.uniform(0, 6):.2f}))'
    Z = 1.15; spin = (-60, 15)
elif name == 'songs':
    def note(x, y, z, k, dbl, ph):
        e = empty('N', (x, y, z)); e.parent = R; e.scale = (k, k, k)
        ball((-.22, 0, 0), .2, G, e, (1.15, .55, .8)).rotation_euler = (0, math.radians(-22), 0); cyl((0, 0, .55), .03, 1.1, G, e)
        if dbl: ball((.55, 0, .1), .2, G, e, (1.15, .55, .8)).rotation_euler = (0, math.radians(-22), 0); cyl((.77, 0, .65), .03, 1.1, G, e); poly([(-.03, .92), (.8, 1.02), (.8, 1.22), (-.03, 1.12)], .1, G, e)
        else: tube([(0, 0, 1.1), (.12, 0, .88), (.38, 0, .7), (.3, 0, .38)], .04, G, e)
        e.driver_add('location', 2).driver.expression = f'{z}+0.12*sin(frame*0.07+{ph})'; e.driver_add('rotation_euler', 2).driver.expression = f'0.45*sin(frame*0.035+{ph})'
    note(-.2, 0, .7, 1.25, True, 0); note(-1.55, .5, .75, .8, False, 2); note(1.6, .6, .65, .85, False, 4); note(-2.7, 1.6, 1.3, .6, True, 1); note(2.7, 1.8, 1.4, .6, True, 3); spin = (-35, 0); Z = 1.2
elif name == 'book':
    cov = coat(mat('Leder', (.2, .008, .015), 0, .4), .4); page = mat('Seite', (.9, .8, .6), 0, .7); e = empty('Bk', (0, 0, .75)); e.parent = R; e.rotation_euler = (math.radians(38), 0, 0)
    for sg in (-1, 1):
        box((sg * .83, 0, -.06), (1.66, 2.2, .05), cov, e, .02); box((sg * .83, -1.08, -.028), (1.62, .025, .012), G, e, .004)
        bm = bmesh.new(); gr = [[bm.verts.new((sg * (i / 24) * 1.55, y, .02 + .2 * math.sin(min(1, i / 24 * 1.15) * math.pi) ** .6 * (1 - i / 34))) for y in (-1.02, 1.02)] for i in range(25)]
        for a, b in zip(gr, gr[1:]): bm.faces.new((a[0], b[0], b[1], a[1]) if sg > 0 else (a[1], b[1], b[0], a[0]))
        me = bpy.data.meshes.new('Pg'); bm.to_mesh(me); bm.free(); q = bpy.data.objects.new('Pg', me); s.collection.objects.link(q); fin(q, page, e); q.modifiers.new('so', 'SOLIDIFY').thickness = .012
        for l in range(9): box((sg * .8, .78 - l * .19, .215 - .0 * l), (random.uniform(.8, 1.05), .022, .004), mat('Tinte', (.12, .06, .03), 0, .8), e, 0.001)
    bb, pw = beam((0, 0, .1), .55, 1.9, 2.6, e, power=1.1); bb.rotation_euler = (math.radians(-38), 0, 0); kv(pw, 25, 0); kv(pw, 75, 1.3)
    st = star_mesh('S', .42, .18, .14); fin(st, G, R, False); key(st, 'location', 35, (0, -.1, .9)); key(st, 'location', 85, (0, -.1, 1.85), -1, 'BACK'); key(st, 'scale', 34, (0, 0, 0)); key(st, 'scale', 75, (1, 1, 1), -1, 'BACK'); st.driver_add('rotation_euler', 2).driver.expression = 'frame*0.045'
    em, ps = particles('Fk', (0, 0, 1.0), .9, [((1, .75, .35), 0, 11, .013, 'ico')], 420, 35, 168, 60, gravity=-.02, brown=.8, ang=0, normal=.9); spin = (-30, 0); Z = 1.25
elif name == 'prayer':
    wax = mat('Wachs', (.92, .82, .62), 0, .45); wb = wax.node_tree.nodes['Principled BSDF']; wb.inputs['Emission Color'].default_value = (1, .42, .12, 1); wb.inputs['Emission Strength'].default_value = .16
    for x, y, h, r in ((-1.05, .1, .75, .27), (-.5, .45, 1.05, .25), (1.0, .0, .95, .27), (-.4, -.6, .45, .22), (.45, -.65, .6, .22)):
        lathe([(0, 0), (r, 0), (r, h - .03), (r - .03, h), (r - .09, h - .05), (0, h - .07)], wax, R, (x, y, 0)); cyl((x, y, h), .012, .16, dark, R); flame((x, y, h + .2), 1.7, R, 28); ring((x, y, .04), r + .04, .035, G, R)
    box((0.12, .75, 1.15), (.13, .1, 2.3), G, R, .025); box((0.12, .75, 1.68), (1.05, .1, .13), G, R, .025); spin = (-28, 4); Z = 1.2; HD = ('interior', .45, 40)
elif name == 'film':
    iron = mat('Messing', (.5, .25, .07), 1, .28); lathe([(0, 0), (.62, 0), (.62, .1), (.5, .16), (.5, .22), (0, .22)], iron, R); lathe([(.6, 1.5), (.62, 1.56), (.35, 1.85), (.16, 1.98), (.16, 2.06), (0, 2.1)], iron, R); ring((0, 0, 2.24), .18, .03, iron, R, (math.pi / 2, 0, 0))
    for i in range(6):
        a = i * math.tau / 6; cyl((.5 * math.cos(a), .5 * math.sin(a), .86), .03, 1.3, iron, R)
    ring((0, 0, .24), .52, .03, G, R); ring((0, 0, 1.5), .55, .035, G, R); lathe([(.46, .25), (.46, 1.48)], clear((1, .6, .25), .12, 'Scheibe', .25), R); lathe([(0, .22), (.17, .22), (.17, .65), (0, .67)], cream, R); flame((0, 0, .8), 2.6, R, 260)
    sn = mat('Schnee', (.07, .1, .19), 0, .75); lathe([(0, .2), (.9, .13), (2.2, .1), (4.5, .09), (9, .06)], sn, None, (0, 0, -.05)); FL = dict(col=(.1, .13, .2), rough=.55)
    particles('Sn', (0, 1, 6), 16, [((.85, .92, 1), 0, 1.4, .018, 'ico'), ((1, 1, 1), 0, 1.2, .012, 'ico')], 3200, -200, 168, 260, gravity=.05, brown=.5, ang=0); HD = ('interior', .55, 40); Z = 1.15; spin = (-50, 10)
elif name == 'dessert':
    cho = coat(mat('Schoko', (.06, .018, .007), 0, .25), 1); cake = mat('Kuchen', (.45, .2, .06), 0, .8)
    lathe([(0, .0), (.5, 0), (.5, .04), (.1, .1), (.08, .3), (.14, .36), (1.35, .42), (1.4, .46), (1.35, .47), (0, .44)], white, R); ring((0, 0, .46), 1.38, .02, G, R)
    def gug(p, z0, r1, h, m, dr=0):
        bm = bmesh.new(); U, V = 144, 40; g = []
        for u in range(U):
            a = u * math.tau / U; fl = 1 + .15 * abs(math.sin(a * 6 + .0)); row = []
            for v in range(V):
                t = v * math.tau / V; rr = r1 * .58 + r1 * .4 * math.cos(t) * fl; zz = h * .5 + h * .5 * math.sin(t); row.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), z0 + zz)))
            g.append(row)
        for u in range(U):
            for v in range(V):
                t = (v + .5) * math.tau / V
                if dr and math.sin(t) < .2 + .3 * math.sin(u * math.tau / U * 13) * math.cos(u * .21): continue
                bm.faces.new((g[u][v], g[(u + 1) % U][v], g[(u + 1) % U][(v + 1) % V], g[u][(v + 1) % V]))
        me = bpy.data.meshes.new('Gu'); bm.to_mesh(me); bm.free(); q = bpy.data.objects.new('Gu', me); s.collection.objects.link(q); fin(q, m, p); q.modifiers.new('su', 'SUBSURF')
        if dr: q.modifiers.new('so', 'SOLIDIFY').thickness = .05; q.modifiers['so'].offset = 1
    gug(R, .47, 1.05, .85, cake); gug(R, .47, 1.05, .86, cho, 1)
    for i in range(9):
        a = i * math.tau / 9; ball((.62 * math.cos(a), .62 * math.sin(a), 1.42), .1, red, R)
    for i in range(26): ball((random.uniform(.35, .85) * math.cos(i * 2.4), random.uniform(.35, .85) * math.sin(i * 2.4), 1.36), .018, G, R)
    cyl((0, 0, 1.3), .05, 1.1, white, R); flame((0, 0, 2.03), 1.8, R, 35); Z = 1.3
elif name == 'gameshow':
    lathe([(0, 0), (1.15, 0), (1.2, .06), (1.2, .3), (1.1, .4), (.95, .42), (0, .42)], dark, R); ring((0, 0, .4), 1.04, .05, G, R)
    d = lathe([(0, 1.02), (.3, 1.0), (.6, .88), (.8, .66), (.86, .42), (0, .42)], coat(mat('Buzzer', (.75, .005, .01), 0, .12, (1, .02, .01), 1.0)), R, sub=1)
    key(d, 'location', 52, 0, 2); key(d, 'location', 58, -.16, 2); key(d, 'location', 70, 0, 2, 'BACK')
    for i in range(20):
        a = i * math.tau / 20; q = ball((1.2 * math.cos(a), 1.2 * math.sin(a), .19), .05, emission(f'Lp{i}', (1, .65, .2), 6), R); so = [x for x in q.data.materials[0].node_tree.nodes if x.type == 'EMISSION'][0].inputs[1]; so.driver_add('default_value').driver.expression = f'14 if int(frame/4+{i})%4<2 else 1'
    for i, (x, y, z, k, ch) in enumerate(((-1.75, .3, 1.35, 1.3, '?'), (1.75, .3, 1.35, 1.3, '!'), (-2.9, 1.8, 2.1, .9, '!'), (2.9, 1.8, 2.1, .9, '?'))):
        t = text(ch, (x, y, z), k, .09, G, bevel=.03); t.parent = R; t.driver_add('location', 2).driver.expression = f'{z}+0.1*sin(frame*0.08+{i * 2})'; t.driver_add('rotation_euler', 2).driver.expression = f'0.5*sin(frame*0.05+{i})'
    st = star_mesh('S', .5, .21, .16); fin(st, G, R, False); key(st, 'location', 56, (0, 0, .6)); key(st, 'location', 82, (0, 0, 1.85), -1, 'BACK'); key(st, 'scale', 56, (0, 0, 0)); key(st, 'scale', 78, (1, 1, 1), -1, 'BACK'); st.driver_add('rotation_euler', 2).driver.expression = 'frame*0.07'
    particles('Fk', (0, 0, 1.0), .5, [((1, .75, .3), 0, 12, .018, 'ico'), ((1, .3, .15), 0, 9, .015, 'ico')], 420, 56, 62, 60, gravity=.4, brown=.5, ang=0, normal=3.2)[1].factor_random = 2.6; spin = (-30, 0); Z = 1.15
elif name in ('escape', 'koffer'):
    lea = coat(mat('Koffer', (.95, .52, .14), 1, .3), .5); inn = mat('Samt', (.3, .01, .02), 0, .8); W, D, H = 2.6, 1.0, .85
    b = empty('Unten', (0, 0, .0)); b.parent = R
    for l, dm in (((0, 0, .04), (W, D, .08)), ((0, -D / 2 + .04, H / 2), (W, .08, H)), ((0, D / 2 - .04, H / 2), (W, .08, H)), ((-W / 2 + .04, 0, H / 2), (.08, D, H)), ((W / 2 - .04, 0, H / 2), (.08, D, H))): box(l, dm, lea, b, .03)
    box((0, 0, .1), (W - .18, D - .18, .05), inn, b); hg = empty('Deckel', (0, D / 2, H)); hg.parent = R
    for l, dm in (((0, -D / 2, .5), (W, D, .08)), ((0, -D + .04, .25), (W, .08, .5)), ((0, -.04, .25), (W, .08, .5)), ((-W / 2 + .04, -D / 2, .25), (.08, D, .5)), ((W / 2 - .04, -D / 2, .25), (.08, D, .5))): box(l, dm, lea, hg, .03)
    for x in (-W / 2 + .16, W / 2 - .16):
        box((x, 0, H / 2), (.14, D + .05, H + .01), dark, b, .02); box((x, -D / 2, .25), (.14, D + .05, .52), dark, hg, .02)
    locks = []
    for i, x in enumerate((-.72, 0, .72)):
        q = empty('Schloss', (x, -D / 2 - .06, H + .02)); q.parent = R; box((0, 0, 0), (.34, .12, .4), mat('Stahl', (.75, .75, .78), 1, .16), q, .04); cyl((0, -.07, -.03), .06, .04, dark, q, rot=(math.pi / 2, 0, 0)); ring((0, 0, .2), .11, .025, G, q, (math.pi / 2, 0, 0)); locks.append(q)
    tube([(-.35, -.5, 1.42), (-.3, -.5, 1.62), (.3, -.5, 1.62), (.35, -.5, 1.42)], .045, dark, hg).location = (0, 0, -H)
    if name == 'koffer':
        N = 132; s.frame_end = N; spin = (-18, 6)
        for i, q in enumerate(locks):
            f = 10 + i * 11; key(q, 'location', f, H + .02, 2); key(q, 'location', f + 22, -1.5, 2, 'QUAD'); key(q, 'location', f, -D / 2 - .06, 1); key(q, 'location', f + 22, -2.2, 1); key(q, 'rotation_euler', f, 0, 0); key(q, 'rotation_euler', f + 22, 4, 0)
        key(hg, 'rotation_euler', 48, 0, 0); key(hg, 'rotation_euler', 84, math.radians(-112), 0, 'BACK')
        bb, pw = beam((0, 0, .82), 1.12, 2.6, 3.6, R, power=1); bb.scale.y = .34; kv(pw, 48, 0); kv(pw, 82, 1.1)
        l = bpy.data.lights.new('In', 'POINT'); l.color = (1, .68, .3); lo = bpy.data.objects.new('In', l); s.collection.objects.link(lo); lo.location = (0, 0, .6); lo.parent = R; l.energy = 0; l.keyframe_insert('energy', frame=48); l.energy = 420; l.keyframe_insert('energy', frame=80)
        st = star_mesh('S', .55, .23, .18); fin(st, G, R, False); key(st, 'location', 58, (0, 0, .4)); key(st, 'location', 100, (0, -.25, 1.85), -1, 'BACK'); key(st, 'scale', 57, (0, 0, 0)); key(st, 'scale', 90, (1, 1, 1), -1, 'BACK'); st.driver_add('rotation_euler', 2).driver.expression = 'frame*0.08'
        particles('Fk', (0, 0, .7), 1.2, [((1, .75, .35), 0, 12, .018, 'ico'), ((1, .92, .7), 0, 14, .012, 'ico')], 1100, 56, 110, 70, gravity=.25, brown=.7, ang=0, normal=3)[1].factor_random = 2.2; Z = 1.1
    else: spin = (-70, 14); Z = .85
elif name == 'gifts':
    def gift(x, y, w, h, m, r, dl):
        e = empty('Ge', (x, y, 0)); e.parent = R; e.rotation_euler = (0, 0, math.radians(r)); box((0, 0, h / 2), (w, w, h), m, e, .02); box((0, 0, h + .04), (w * 1.07, w * 1.07, .16), m, e, .02); t = w * .15
        for a, b in ((t, w * 1.015), (w * 1.015, t)): box((0, 0, h / 2), (a, b, h + .004), G, e, .005)
        for a, b in ((t, w * 1.085), (w * 1.085, t)): box((0, 0, h + .04), (a, b, .17), G, e, .005)
        for i in range(8):
            a = i * math.tau / 8; k = w * .28; c, d = math.cos(a), math.sin(a); tube([(0, 0, h + .13), (c * k * .7, d * k * .7, h + .13 + k * .95), (c * k * 1.5, d * k * 1.5, h + .13 + k * .75), (c * k * 1.1, d * k * 1.1, h + .13 + k * .1), (0, 0, h + .13)], w * .034, G, e)
        z = 6; key(e, 'location', 1 + dl, 5.5, 2); key(e, 'location', 26 + dl, 0, 2, 'BOUNCE')
    gift(0, .1, 1.25, 1.2, red, 12, 0); gift(-1.35, -.1, .95, .75, green, -18, 9); gift(1.35, -.15, .9, .95, white, 25, 15); gift(-.6, -1.05, .6, .42, white, 30, 24); gift(.7, -1.0, .62, .5, green, -12, 29); spin = (-20, 8); Z = .95
elif name == 'geschenk':
    N = 108; s.frame_end = N; spin = (-28, 10); e = empty('Box', (0, 0, 0)); e.parent = R; W = 1.35; coat(red, .15)
    for l, dm in (((0, 0, .03), (W, W, .06)), ((0, -W / 2, .6), (W, .06, 1.2)), ((0, W / 2, .6), (W, .06, 1.2)), ((-W / 2, 0, .6), (.06, W, 1.2)), ((W / 2, 0, .6), (.06, W, 1.2))): box(l, dm, red, e, .012)
    for x, y, a, b in ((0, -W / 2 - .03, .2, .02), (0, W / 2 + .03, .2, .02), (-W / 2 - .03, 0, .02, .2), (W / 2 + .03, 0, .02, .2)): box((x, y, .6), (a, b, 1.2), G, e, .004)
    d = empty('D', (0, 0, 1.2)); d.parent = e; box((0, 0, .09), (W * 1.09, W * 1.09, .2), red, d, .02)
    for a, b in ((.21, W * 1.1), (W * 1.1, .21)): box((0, 0, .09), (a, b, .212), G, d, .005)
    for i in range(10):
        a = i * math.tau / 10; k = .4; c, q = math.cos(a), math.sin(a); tube([(0, 0, .19), (c * k * .7, q * k * .7, .19 + k), (c * k * 1.6, q * k * 1.6, .19 + k * .75), (c * k * 1.1, q * k * 1.1, .19 + k * .1), (0, 0, .19)], .045, G, d)
    for f, v in ((10, 0), (13, 5), (16, -5), (19, 7), (22, -7), (25, 8), (28, 0)): key(e, 'rotation_euler', f, math.radians(v), 1); key(e, 'location', f, abs(v) * .012, 2)
    key(d, 'location', 28, 1.2, 2); key(d, 'location', 50, 5.2, 2, 'QUAD'); key(d, 'location', 28, 0, 0); key(d, 'location', 50, 1.5, 0); key(d, 'rotation_euler', 28, 0, 1); key(d, 'rotation_euler', 50, math.radians(150), 1)
    bb, pw = beam((0, 0, 1.17), .6, 1.9, 3.6, e); kv(pw, 27, 0); kv(pw, 40, 1.7); kv(pw, N, 1.0)
    l = bpy.data.lights.new('In', 'POINT'); l.color = (1, .68, .3); lo = bpy.data.objects.new('In', l); s.collection.objects.link(lo); lo.location = (0, 0, .8); lo.parent = e; l.energy = 0; l.keyframe_insert('energy', frame=27); l.energy = 420; l.keyframe_insert('energy', frame=38)
    st = star_mesh('S', .5, .21, .17); fin(st, G, R, False); key(st, 'location', 30, (0, 0, .5)); key(st, 'location', 66, (0, 0, 2.1), -1, 'BACK'); key(st, 'scale', 29, (0, 0, 0)); key(st, 'scale', 58, (1, 1, 1), -1, 'BACK'); st.driver_add('rotation_euler', 2).driver.expression = 'frame*0.09'
    particles('Fk', (0, 0, 1.1), .9, [((1, .75, .35), 0, 13, .018, 'ico'), ((1, .92, .7), 0, 14, .012, 'ico'), ((1, .3, .12), 0, 9, .016, 'ico')], 1300, 28, 44, 75, gravity=.35, brown=.6, ang=0, normal=4.2)[1].factor_random = 2.8; Z = 1.25
elif name == 'pokal':
    N = 144; s.frame_start, s.frame_end = 201, 344; Z = 1.55
    prof = [(0, 0), (.55, 0), (.57, .05), (.5, .1), (.24, .16), (.12, .28), (.09, .48), (.17, .58), (.17, .64), (.09, .72), (.14, .8), (.4, .92), (.64, 1.15), (.77, 1.5), (.83, 1.92), (.88, 1.98), (.86, 2.02), (.8, 1.98), (.74, 1.5), (.58, 1.18), (.3, .96), (0, .94)]
    lathe(prof, G, R, (0, 0, .62), 128, 2)
    for sg in (-1, 1): tube([(sg * .76, 0, 2.42), (sg * 1.05, 0, 2.6), (sg * 1.42, 0, 2.35), (sg * 1.2, 0, 1.85), (sg * .85, 0, 1.68), (sg * .62, 0, 1.72)], .05, G, R)
    ring((0, 0, 2.18), .815, .02, G, R); q = star_mesh('E', .3, .13, .08); fin(q, red, R, False); q.location = (0, -.79, 2.12); q.rotation_euler = (math.radians(12), 0, 0); q2 = star_mesh('E', .3, .13, .08); fin(q2, red, R, False); q2.location = (0, .79, 2.12)
    lathe([(0, 0), (.85, 0), (.85, .12), (.76, .16), (.72, .5), (.78, .56), (.78, .62), (0, .62)], dark, R); ring((0, 0, .14), .83, .025, G, R); ring((0, 0, .59), .77, .025, G, R)
    st = star_mesh('S', .34, .145, .12); fin(st, G, R, False); st.location = (0, 0, 2.98)
    R.driver_add('rotation_euler', 2).driver.expression = '(frame-201)/144*2*pi'; st.driver_add('rotation_euler', 2).driver.expression = '(frame-201)/72*2*pi'
elif name == 'titel':
    N = 192; s.frame_end = N; Z = 1.9; G = gold(.13)
    def line(t, z, k, f0):
        x = 0; w = []; e = empty('L' + t, (0, 0, z)); objs = []
        for ch in t:  # jeder Buchstabe einzeln
            q = text(ch, (0, 0, 0), k, .13, G, bevel=.03); q.data.align_x = 'LEFT'; q.data.align_y = 'CENTER'; bpy.context.view_layer.update(); ww = q.dimensions.x; objs.append((q, x, ww)); x += ww + k * .09
        for i, (q, x0, ww) in enumerate(objs):
            q.data.align_x = 'CENTER'; q.parent = e; px = x0 + ww / 2 - x / 2; f = f0 + i * 2.2
            q.location = (px, 0, 0); key(q, 'location', f, (px * 2.2, -6, 1.5)); key(q, 'location', f + 24, (px, 0, 0), -1, 'BACK'); key(q, 'rotation_euler', f, (math.radians(-60), 0, math.radians(200))); key(q, 'rotation_euler', f + 26, (math.pi / 2, 0, 0), -1, 'BACK')
            key(q, 'scale', f - 1, (0, 0, 0)); key(q, 'scale', f + 5, (1, 1, 1))
    line('CHRISTMAS', 2.75, .95, 8); line('EXPERIENCE', 1.75, .95, 24); line('2026', .62, 1.15, 48)
    st = star_mesh('S', .42, .18, .15); fin(st, G, None, False); key(st, 'location', 60, (5, 18, 7)); key(st, 'location', 104, (0, 0, 3.75), -1, 'BACK'); st.driver_add('rotation_euler', 2).driver.expression = 'frame*0.08'
    particles('Fk', (0, 0, 3.7), .2, [((1, .75, .35), 0, 13, .018, 'ico'), ((1, .92, .7), 0, 14, .012, 'ico')], 700, 98, 104, 70, gravity=.25, brown=.6, ang=0, normal=2.5)[1].factor_random = 2.5
    particles('Sn', (0, 3, 9), 24, [((.9, .95, 1), 0, 1.6, .02, 'ico'), ((1, 1, 1), 0, 1.4, .013, 'ico')], 3500, -250, N, 300, gravity=.05, brown=.4, ang=0); FL = dict(col=(.02, .025, .05), rough=.14, radius=11); HD = ('interior', 1.3, 40)
else: raise SystemExit('unbekannt ' + name)

F1 = s.frame_start
if name not in ('pokal', 'titel'): key(R, 'rotation_euler', 1, math.radians(spin[0]), 2); key(R, 'rotation_euler', int(N * .48), math.radians(spin[1] - 6), 2); key(R, 'rotation_euler', N, math.radians(spin[1] + 6), 2)
if name not in ('koffer', 'gifts', 'geschenk', 'pokal', 'titel'): key(R, 'scale', 1, (.55,) * 3); key(R, 'scale', 30, (1, 1, 1), -1, 'BACK')
hdri(*HD); lights(Z, .6 if name in ('prayer', 'film') else 1)
if name == 'pokal':  # schwarzer Hintergrund, wird auf der Webseite über die Bühne gelegt; nahtlose Schleife
    s.world.node_tree.nodes['Background.001'].inputs[0].default_value = (0, 0, 0, 1); c, _ = cam(Z, 9, 9, .5, 50, 4, 0, 144, 0); c.animation_data_clear(); c.location = (0, -9, 2.0)
elif name == 'titel': floor(**FL); bokeh(150, (6, 24)); cam(Z, 11.8, 8.7, .3, 38, 1.4, 0, N, 1.6)
else: floor(**FL); bokeh(); dust(N); cam(Z, frames=N, shift=-.03 if name in ('koffer', 'geschenk') else -.085, d1=8.4 if name in ('koffer', 'geschenk', 'prayer', 'film', 'fondue') else 7.4)
go(o, name)
