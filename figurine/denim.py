"""Loose denim and ivory leather sneakers. Local front -Y, up Z."""
from math import sin, cos, pi, copysign
from mathutils import Vector
import bpy


def make_legs():
    palette = {
        'Washed indigo': ('293651', .83),
        'Denim roll': ('3e4d69', .84),
        'Denim seam': ('17263d', .8),
        'Faded thread': ('8f8470', .73),
        'Sand rubber': ('b59974', .65),
        'Milk sole': ('e8dfcb', .56),
        'Ivory upper': ('f7f2e8', .49),
        'Chalk suede': ('dccdb8', .73),
        'Warm canvas': ('bbb1a3', .68),
        'Cotton lace': ('fffaf0', .72)
    }
    mats = {}
    def linear(h):
        v = int(h, 16) / 255
        return v / 12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    for label, (rgb, roughness) in palette.items():
        c = tuple(linear(rgb[i:i+2]) for i in (0, 2, 4)) + (1.,)
        m = bpy.data.materials.new(label)
        m.use_nodes = True
        m.diffuse_color = c
        bs = m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value = c
        bs.inputs['Roughness'].default_value = roughness
        mats[label] = m

    def signpow(v, p):
        return copysign(abs(v)**p, v)
    def circ(n):
        return (2*pi*i/n for i in range(n))

    # Make independent but batched surfaces. A loop is CCW looking back
    # down the axis of extrusion. Slice edges can be left open for appliqué.
    def loft(mat, rings, wrap=True, caps=True):
        n = len(rings[0])
        verts, faces = batches.setdefault(mat, ([], []))
        base = len(verts)
        for r, ring in enumerate(rings):
            for p in ring:
                verts.append(transform(*p))
            if r:
                prev = base+(r-1)*n
                for i in range(n if wrap else n-1):
                    a, b = prev+i, prev+(i+1)%n
                    faces.append((a, b, b+n, a+n))
        if caps:
            faces.append(tuple(reversed(range(base, base+n))))
            faces.append(tuple(range(len(verts)-n, len(verts))))

    def tube(mat, points, radius, count=6):
        rings = []
        vecs = list(map(Vector, points))
        u = None
        for i, p in enumerate(vecs):
            tangent = (vecs[min(i+1, len(vecs)-1)]-vecs[max(0, i-1)]).normalized()
            if u is None:
                u = tangent.orthogonal().normalized()
            v = tangent.cross(u).normalized()
            u = v.cross(tangent).normalized()
            rings.append([p + radius*(u*cos(t) + v*sin(t)) for t in circ(count)])
        loft(mat, rings)

    def flush(label):
        for mat, (vertices, faces) in batches.items():
            mesh = bpy.data.meshes.new(label+' / '+mat)
            mesh.from_pydata(vertices, [], faces)
            mesh.materials.append(mats[mat])
            mesh.polygons.foreach_set("use_smooth", [True]*len(faces))
            mesh.update()
            obj = bpy.data.objects.new(mesh.name, mesh)
            bpy.context.collection.objects.link(obj)
        batches.clear()

    batches = {}
    transform = lambda x,y,z: (x,y,z)
    # Curved seat joins the two legs under the jacket.
    loft('Washed indigo', [[(w*signpow(cos(t), .83), d*signpow(sin(t), .83),z)
                            for t in circ(24)]
                          for z,w,d in ((.77,.23,.175),(.802,.43,.241),
                                        (.884,.557,.297),(1.045,.568,.326),
                                        (1.15,.53,.298))])
    flush('Denim seat')

    for side in (-1, 1):
        label = 'Left' if side == -1 else 'Right'
        angle = side*(.235 if side<0 else .174)
        cx, cy = side*.327, side*-.023
        def transform(x,y,z):
            return (cx+x*cos(angle)-y*sin(angle),cy+x*sin(angle)+y*cos(angle),z)

        # Layered outsole, a shallow waist and a wider forefoot.
        def footprint(t, z, scale):
            q = signpow(sin(t),.715)
            return (.282*signpow(cos(t),.715)*(1-.065*q)*scale,
                    -.144+.435*q*scale,z+.021*max(-q, 0)**5)
        def sole(mat, rows):
            loft(mat, [[footprint(t,z,k) for t in circ(32)] for z,k in rows])
        sole('Sand rubber', [(0,.93),(.004,.969),(.014,.991),(.031,.995)])
        sole('Milk sole',[(.025,.983),(.033,.999),(.046,1),(.086,1),
                          (.098,.985),(.102,.951)])
        sole('Chalk suede',[(.061,1.001),(.065,1.002),(.068,1.001)])

        # From toe to heel. Delta of the top line defines the leather vamp.
        rows = [(-.556,.129),(-.548,.167),(-.524,.2),(-.494,.216),
                (-.45,.229),(-.407,.239),(-.366,.26),(-.325,.286),
                (-.287,.308),(-.24,.324),(-.2,.333),(-.149,.323),
                (-.05,.298),(.068,.292),(.179,.303),(.222,.29),
                (.248,.248),(.26,.177),(.262,.134)]
        def shoe(y,u,delta=0):
            q=(y+.144)/.413
            r=.257*(1-.065*q)*max(.0001,1-abs(q)**2.8)**(1/2.8)
            for (y1,h1),(y2,h2) in zip(rows,rows[1:]):
                if y <= y2:
                    high=h1+(h2-h1)*(y-y1)/(y2-y1)
                    break
            return ((r+delta)*u,y,.092+(high+delta-.092)*max(0.,1-abs(u)**2.65)**(1/2.65))
        def edge(y, t):
            u=signpow(cos(t),.76)
            x,_,z=shoe(y,u)
            return (x,y,z if sin(t)<=0 else .091-.017*sin(t))
        loft('Ivory upper', [[edge(y,t) for t in circ(24)] for y,h in rows])
        def patch(mat, path, width, rise):
            loft(mat, [[shoe(y,start+(end-start)*j/width,rise) for j in range(width+1)]
                       for y,start,end in path], False, False)
        patch('Warm canvas', [(y,-.49,.49) for y,h in rows[5:12]],6,.009)
        for s in (-1,1):
            def strip(points):
                return [(y,a,b) if s==1 else (y,-b,-a) for y,a,b in points]
            patch('Chalk suede',strip([(-.412,.367,.48),(-.39,.34,.65),
                  (-.325,.351,.697),(-.287,.356,.718),(-.24,.37,.75),
                  (-.20,.38,.799),(-.149,.39,.89),(-.05,.43,.97),
                  (.055,.63,.99),(.17,.802,.998)]),4,.014)
            patch('Chalk suede',strip([(-.545,.27,1),(-.524,.565,1),
                  (-.494,.741,1),(-.45,.838,1),(-.4,.884,1),
                  (-.338,.937,1),(-.275,.984,1)]),5,.009)
            patch('Chalk suede',strip([(.079,.992,1),(.159,.82,1),
                  (.211,.56,1),(.24,.391,1),(.258,0,1)]),5,.011)
            tube('Cotton lace',[shoe(y,s*u,.012) for y,u in
                 [(-.538,.448),(-.523,.618),(-.495,.776),(-.455,.857),
                  (-.41,.905),(-.338,.952)]],.0034,5)
            tube('Ivory upper',[shoe(y,s*u,.017) for y,u in
                 [(-.376,.577),(-.33,.6),(-.278,.64),(-.23,.687),
                  (-.17,.734),(-.12,.791),(-.05,.87)]],.0035,5)
        # Laces follow the slope and the transverse curvature of the vamp.
        for i,y in enumerate((-.377,-.326,-.274,-.225)):
            tube('Cotton lace',[shoe(y+.014*(1-(k/5)**2),.485*k/5,.024)
                                 for k in range(-5,6)],.014,8)
        flush(label+' trainer')

        # Irregular ankle breaks taper into a tailored thigh. The offset
        # from each shoe centre converges gradually toward the hip.
        def transform(x,y,z):
            return (cx+x,cy+y,z)
        def fabric(t, z, w, depth, slope, extra=0):
            f=min(1,max(0,(z-.29)/.69))
            u=signpow(cos(t),.84)
            v=signpow(sin(t),.84)
            x=(w+extra)*u - side*.043*f
            y=(depth+extra)*v - .018 + (.018-cy)*f
            return x,y,z+u*slope*side+.012*v*(1-f)
        leg = [(.273,.223,.209,0),(.308,.246,.225,.009),
               (.374,.247,.235,.019),(.408,.276,.253,.022),
               (.443,.279,.263,.016),(.476,.254,.245,.003),
               (.5,.248,.24,-.017),(.543,.264,.258,-.035),
               (.585,.261,.258,-.021),(.658,.251,.247,.011),
               (.752,.268,.264,.022),(.865,.287,.291,.008),
               (1.016,.298,.306,.001),(1.15,.278,.277,0)]
        cuff=[(.262,.237,.228,.019),(.268,.255,.243,.019),
              (.286,.26,.25,.018),(.339,.264,.254,.016),
              (.356,.259,.251,.017),(.364,.241,.236,.019)]
        for cloth,shape in [('Washed indigo',leg),('Denim roll',cuff)]:
            loft(cloth,[[fabric(t,*row) for t in circ(24)] for row in shape])
        for z in (.286,.338):
            tube('Denim seam',[fabric(t,z,.261,.252,.017,.002) for t in
                 [2*pi*j/32 for j in range(33)]],.0037,5)

        def seam(angle,rows,dist=.002):
            t=angle if side>0 else pi-angle
            return [fabric(t,*r,dist) for r in rows]
        tube('Denim seam',seam(-.373,leg[2:]),.0083)
        tube('Denim roll',seam(-.409,leg[2:],.004),.0054)
        tube('Denim seam',seam(-2.906,leg[2:]),.0054)
        path=seam(-.442,leg[2:],.005)
        for a,b in zip(path,path[1:]):
            a,b=Vector(a),Vector(b)
            n=max(1,round((b-a).length/.046))
            for i in range(n):
                tube('Faded thread',[a.lerp(b,(i+.08)/n),a.lerp(b,(i+.58)/n)],.0024,4)
        flush(label+' denim')
