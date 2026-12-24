"""Build the compact real-time asset from Winter-Thanos.blend.
Vertex colours carry the albedo and baked AO. Five materials for the entire toy."""
import bpy,sys,os
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'Winter-Thanos.blend'))
scene=bpy.context.scene
groups={}
for obj in list(scene.objects):
    if obj.type!='MESH':continue
    mat=obj.data.materials[0]
    if mat.name=='Clear acetate':continue
    shader=mat.node_tree.nodes.get('Principled BSDF')
    rgb=shader.inputs['Base Color'].default_value[:3]
    roughness=shader.inputs['Roughness'].default_value
    name='Metal' if mat.metallic>.1 and mat.name!='Black acetate' else 'Polished' if roughness<.35 else 'Textile' if roughness>=.65 else 'Satin'
    base_count=len(obj.data.vertices)
    ratio=.26
    if obj.name.startswith('Titan'):ratio=.29
    if obj.name.startswith(('Optical','Iris','Eyes','Catchlight','Bridge','Brows','Upper eyelid','Chin channels')):ratio=.48
    if base_count<180:ratio=.64
    if obj.name.startswith(('Scarf • ribbing','Fringe','Zip teeth','Knit ribs')):ratio=.16
    if base_count>=48:
        mod=obj.modifiers.new('LOD','DECIMATE')
        mod.ratio=ratio
        mod.use_collapse_triangulate=True
    dg=bpy.context.evaluated_depsgraph_get()
    ctx=obj.evaluated_get(dg)
    data=ctx.to_mesh()
    col=data.color_attributes.get('AO')
    vs,fs,colors=groups.setdefault(name,([],[],[]))
    k=len(vs)
    for i,v in enumerate(data.vertices):
        vs.append(obj.matrix_world@v.co)
        vcol=col.data[i].color[0] if col else 1.
        colors.append((rgb[0]*vcol,rgb[1]*vcol,rgb[2]*vcol,1.))
    fs.extend([tuple(i+k for i in p.vertices) for p in data.polygons])
    ctx.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
for name,(vs,fs,colors) in groups.items():
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs);me.update()
    for p in me.polygons:p.use_smooth=len(p.vertices)<=4
    obj=bpy.data.objects.new(name,me)
    scene.collection.objects.link(obj)
    col=me.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    me.color_attributes.active_color=col
    for i,c in enumerate(colors):col.data[i].color=c
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(1,1,1,1)
    mat.roughness={'Metal':.29,'Polished':.26,'Textile':.8,'Satin':.46}[name]
    mat.metallic=.6 if name=='Metal' else 0.
    me.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=str(root/'Winter-Thanos-Lite.glb'),export_format='GLB',export_yup=True,export_animations=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_apply=True)
print('Light version',sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH'),'triangles')

