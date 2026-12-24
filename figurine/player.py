"""Build a rigged runtime GLB from the original editable figurine, without changing it.

Run with Python 3.11 and bpy 4.5.3. Joint positions below are in the sculpture's
original drawing units, converted to metres at export. +Z faces the camera in GLTF.
"""
from pathlib import Path
from math import cos, sin, pi
import bpy
from mathutils import Vector

folder = Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(folder / 'Winter-Thanos.blend'))
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE_NEXT'
groups = {}


def xyz(x, y, z):
    return Vector((x, -z, y)) * .5


def smooth(x, a, b):
    u = min(1., max(0., (x-a)/(b-a)))
    return u*u*(3.-2.*u)


def weights(o, v):
    """Two influences around the knees, ankles and hips. Sleeves already have
    padded sections, so each section stays rigid to preserve its stitched edge."""
    x, _, z = v.co * 10
    name, layer = o.name, o.users_collection[0].name
    if layer in ('Spectacles', 'Head'):
        return {'Head': 1}
    if layer == 'Takeaway':
        return {'ForeB': 1}
    if layer == 'Hands':
        return {'ForeA' if x < 0 else 'ForeB': 1}
    if layer == 'Denim and sneakers':
        if name.startswith('Denim seat'):
            return {'Hip': 1}
        side = 'A' if name.startswith('Left') else 'B'
        if 'trainer' in name:
            return {'Foot'+side: 1}
        hip = smooth(z, .82, 1.11)
        shin = 1-smooth(z, .43, .74)
        foot = 1-smooth(z, .32, .42)
        return {'Hip': hip, 'Thigh'+side: 1-hip-shin,
                'Shin'+side: shin-foot, 'Foot'+side: foot}
    if name in sleeve_cuts:
        forearm = bool(v.groups and v.groups[0].weight > .5)
        return {('Fore' if forearm else 'Arm') + ('A' if x < 0 else 'B'): 1}
    if name in ('Knitted cuffs', 'Cuff trim'):
        return {'ForeA' if x < 0 else 'ForeB': 1}
    return {'Body': 1}


# The original tube sections meet at ring 26 of each sleeve centreline.
# Tag the entire lower sections before simplifying their disconnected islands.
sleeve_cuts = {'Padded sleeves': 15*24, 'Padded sleeves.001': 13*24,
               'Sleeve channels': 3*24}
for o in list(scene.objects):
    if o.type != 'MESH':
        continue
    name, mat = o.name, o.data.materials[0]
    if mat.name == 'Clear acetate':
        bpy.data.objects.remove(o, do_unlink=True)
        continue
    shader = mat.node_tree.nodes.get('Principled BSDF')
    rgb = shader.inputs['Base Color'].default_value[:3]
    roughness = shader.inputs['Roughness'].default_value
    batch = 'Gloss' if roughness < .35 else 'Fabric' if roughness >= .65 else 'Satin'
    count = len(o.data.vertices)
    if name in sleeve_cuts:
        lower = o.vertex_groups.new(name='lower')
        lower.add([i for i in range(count) if i % (count//2) >= sleeve_cuts[name]], 1., 'REPLACE')
    ratio = .235
    if name.startswith(('Optical', 'Eyes', 'Iris', 'Eyebrows', 'Pupils', 'Catchlight', 'Chin channels')):
        ratio = .38
    elif name.startswith(('Scarf • ribbing', 'Fringe', 'Zip teeth', 'Knit ribs')):
        ratio = .105
    elif count < 180:
        ratio = .58
    if count >= 48:
        modifier = o.modifiers.new('LOD', 'DECIMATE')
        modifier.ratio = ratio
        modifier.use_collapse_triangulate = True
    ctx = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = ctx.to_mesh()
    ao = mesh.color_attributes.get('AO')
    # Batch solids but retain a separately switchable hand for the victory pose.
    remap = []
    for v in mesh.vertices:
        w = weights(o, v)
        bucket = 'Fist' if o.users_collection[0].name == 'Hands' and 'ForeA' in w else batch
        vs, fs, cs, ws = groups.setdefault(bucket, ([], [], [], []))
        remap.append((fs, len(vs)))
        pt = (o.matrix_world @ v.co)*5
        if name.startswith('Scarf • ribbing') and pt.y>.205:
            # The hood covers the scarf at the back. Keep simplified wool
            # stitches from poking through its outer surface.
            pt.y -= .02
        vs.append(pt)
        c = ao.data[v.index].color[0] if ao else 1.
        cs.append(tuple(t*c for t in rgb)+(1.,))
        ws.append(w)
    for p in mesh.polygons:
        fs = remap[p.vertices[0]][0]
        assert all(remap[i][0] is fs for i in p.vertices)
        fs.append(tuple(remap[i][1] for i in p.vertices))
    ctx.to_mesh_clear()
    bpy.data.objects.remove(o, do_unlink=True)


def round_part(bucket, joint, color, p, q, radius, depth, segments=12, rings=8, tube=0):
    """Small ellipsoid with its long axis between two extremities."""
    vs, fs, cs, ws = groups.setdefault(bucket, ([], [], [], []))
    a, b = Vector(p), Vector(q)
    up = (b-a).normalized()
    right = up.cross(Vector((0, 0, 1))).normalized()
    front = right.cross(up)
    start = len(vs)
    for j in range(rings+1):
        phi = (j/rings-.5)*(pi-.012)
        for i in range(segments):
            theta = i*2*pi/segments
            along = sin(phi)
            if tube:
                # Cylindrical finger with gently rounded pads at both ends.
                along = (1-tube)*along + tube*max(-1,min(1,phi*3))
            pt = (a+b)*.5 + (b-a)*(.5*along)
            pt += (right*radius*sin(theta) + front*depth*cos(theta))*cos(phi)
            vs.append(xyz(*pt))
            ws.append({joint: 1})
            cs.append((*color, 1.))
            if j:
                k = start + (j-1)*segments
                l = (i+1) % segments
                fs.append((k+i, k+l, k+l+segments, k+i+segments))


for s, suffix in ((-1, 'A'), (1, 'B')):
    # Cover the exposed seam as the original tucked elbows straighten.
    round_part('Satin', 'Arm'+suffix, (.018, .022, .035),
               (.85*s, 1.26, .25), (.85*s, 1.75, .25), .239, .236, 16, 10)

wrist = Vector((-.364, 1.571, .828))
skin = (.31855, .15293, .38133)


def hand(p, q, r, d, tube=0):
    round_part('Victory', 'Palm', skin, wrist+Vector(p), wrist+Vector(q), r, d, tube=tube)


hand((0, -.065, 0), (0, .31, 0), .192, .105)
hand((.069, .168, .012), (.234, .56, .008), .058, .058, .6)
hand((.014, .178, 0), (-.106, .58, .018), .059, .059, .6)
hand((-.065, .125, .067), (-.074, .316, .039), .052, .064)
hand((-.135, .110, .049), (-.161, .274, .031), .047, .061)
hand((.138, .086, .03), (-.055, .203, .13), .062, .057)

armature = bpy.data.armatures.new('Rig')
rig = bpy.data.objects.new('Player', armature)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')


def bone(name, parent, x, y, z):
    b = armature.edit_bones.new(name)
    b.head = xyz(x, y, z)
    b.tail = b.head + Vector((0, 0, .06))
    if parent:
        b.parent = armature.edit_bones[parent]


bone('Hip', None, 0, .96, 0)
bone('Body', 'Hip', 0, 1.08, 0)
bone('Head', 'Body', 0, 2.302, 0)
for s, suffix in ((-1, 'A'), (1, 'B')):
    bone('Thigh'+suffix, 'Hip', .285*s, .96, 0)
    bone('Shin'+suffix, 'Thigh'+suffix, .31*s, .59, 0)
    bone('Foot'+suffix, 'Shin'+suffix, .327*s, .268, 0)
    bone('Arm'+suffix, 'Body', .702*s, 1.96, .036)
    bone('Fore'+suffix, 'Arm'+suffix, .85*s, 1.505, .25)
bone('Palm', 'ForeA', *wrist)
bpy.ops.object.mode_set(mode='OBJECT')

for name, (vs, fs, cs, ws) in groups.items():
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    me.update()
    for p in me.polygons:
        p.use_smooth = len(p.vertices) <= 4
    obj = bpy.data.objects.new(name, me)
    scene.collection.objects.link(obj)
    cols = me.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    me.color_attributes.active_color = cols
    for i, c in enumerate(cs):
        cols.data[i].color = c
    material = bpy.data.materials.new(name)
    material.diffuse_color = (1., 1., 1., 1.)
    material.roughness = {'Gloss': .24, 'Fabric': .81}.get(name, .47)
    me.materials.append(material)
    influences = {b.name: obj.vertex_groups.new(name=b.name) for b in armature.bones}
    for i, w in enumerate(ws):
        for key, value in w.items():
            if value > 0:
                influences[key].add([i], value, 'REPLACE')
    obj.parent = rig
    obj.modifiers.new('Skin', 'ARMATURE').object = rig

bpy.ops.export_scene.gltf(filepath=str(folder/'player.glb'), export_format='GLB',
    export_yup=True, export_animations=False, export_vertex_color='ACTIVE',
    export_all_vertex_colors=True, export_skins=True, export_apply=False)
print('Runtime player:', sum(len(o.data.loop_triangles) for o in scene.objects if o.type == 'MESH'), 'triangles')
