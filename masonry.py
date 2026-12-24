import math, os, bpy, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
groups={}
def box(x,y,z,w,h,d,m='Sandstone',a=0):
    vs,fs=groups.setdefault(m,([],[]))
    b=len(vs)
    c,s=math.cos(a),math.sin(a)
    for j in [-1,1]:
        for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            vs.append((x+u*w*c/2-v*d*s/2,-z+u*w*s/2+v*d*c/2,y+j*h/2))
    fs.extend([[b+i for i in f] for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
def bake(filename,colors,samples=12,bevel=True):
    scene=bpy.context.scene
    objects=[]
    vertices=[];faces=[]
    for name,(vs,fs) in groups.items():
        faces.extend([[i+len(vertices) for i in f] for f in fs]);vertices.extend(vs)
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(vs,[],fs);mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(obj)
        objects.append(obj)
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=[(i/255)**2.2 for i in bytes.fromhex(colors[name])]+[1]
        mat.roughness=.29 if name=='Glass' else .78
        mesh.materials.append(mat)
    # Bake short-range ambient occlusion to each corner for WebGL.
    tree=BVHTree.FromPolygons(vertices,faces)
    for obj in objects:
        me=obj.data
        ao=me.color_attributes.new(name='AO',type='BYTE_COLOR',domain='CORNER')
        me.color_attributes.active_color=ao
        for p in me.polygons:
            n=p.normal
            for i in p.loop_indices:
                point=me.vertices[me.loops[i].vertex_index].co.lerp(p.center,.115)+n*.035
                occ=0
                for k in range(samples):
                    ray=Vector((random.uniform(-1,1),random.uniform(-1,1),random.uniform(-1,1))).normalized()
                    if ray.dot(n)<0:ray.negate()
                    dist=tree.ray_cast(point,ray,4)[3]
                    if dist!=None:occ+=1-dist/4
                v=1-.55*occ/samples
                ao.data[i].color=(v,v,v,1)
        if bevel and obj.name in ['Ivory','Sandstone','Granite']:
            mod=obj.modifiers.new('Soft stone edges','BEVEL')
            mod.width=.054;mod.segments=2
            mod.harden_normals=True
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(filename+'.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(filename.lower()+'.glb'),export_format='GLB',export_apply=True,export_vertex_color='ACTIVE',export_yup=True)
    
    