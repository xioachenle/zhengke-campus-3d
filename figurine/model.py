"""Winter Thanos | Sculpted vinyl collectible. Run using Blender 4.5 / bpy.
Coordinates: X to viewer's right, front -Y, vertical Z. One unit = 0.1 m.
The figurine is self contained, the picture is only a visual reference."""
import bpy, math, os, sys, random, time
from math import sin,cos,sqrt,exp,pi,atan2
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
os.chdir(ROOT)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
TAU=pi*2
parts={}
group='Head'
mats={}
def mat(name,color,rough=.52,metallic=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=[((v/255+.055)/1.055)**2.4 if v>10 else v/255/12.92 for v in bytes.fromhex(color)]+[1]
    m.roughness=rough
    m.metallic=metallic
    mats[name]=m
    return name
skin=mat('Mauve vinyl','996da6',.5)
jaw=mat('Chin','996ba1')
lip=mat('Lower lip','895785')
crease=mat('Skin folds','734877')
line=mat('Deep purple','452741')
brow=mat('Brows','41294f')
ear=mat('Ear blush','88577d')
black=mat('Espresso','15111c',.26)
acetate=mat('Black acetate','131623',.22,.13)
lens=mat('Clear acetate','b3d6ec',.14)
mats[lens].diffuse_color[3]=.064
white=mat('Warm white','fff4eb',.28)
cacao=mat('Cocoa','65362b',.3)
honey=mat('Amber','c67835',.3)
spark=mat('Catchlight','ffffff',.22)
graphite=mat('Midnight puffer','222632',.4)
shell=mat('Puffer panels','2b303d',.39)
seam=mat('Seams','11151f',.6)
hem=mat('Hem','171a24')
stitch=mat('Stitching','424456')
zipper=mat('Gunmetal','9692a0',.28,.61)
gray=mat('Heather hoodie','948f8b',.8)
hood=mat('Cotton lining','b9b3a9',.84)
ivory=mat('Vanilla wool','f0dfc6',.85)
rib=mat('Raised knit','f8e8d2',.86)
wool=mat('Knit shadow','d6bea0',.88)
coffee=mat('Cinnamon paper','b05b31',.69)
kraft=mat('Kraft sleeve','d38a53',.74)
cup=mat('Ceramic white','ffefdd',.39)
leather=mat('Leather loop','a4522c')
brass=mat('Warm brass','e8b574',.33,.58)
def add(name,m,vs,fs):
    vv,ff=parts.setdefault((group,name,m),([],[]))
    off=len(vv)
    vv.extend(vs)
    ff.extend([tuple(j+off for j in f) for f in fs])
def rings(name,m,grid,cap=True,closed=False,reverse=False):
    n=len(grid[0]); h=len(grid)
    faces=[]
    for j in range(h if closed else h-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n;c=((j+1)%h)*n+(i+1)%n;d=((j+1)%h)*n+i
            faces.append((a,b,c,d))
    if cap and not closed: faces.extend([tuple(reversed(range(n))),tuple(range(n*(h-1),n*h))])
    if reverse:faces=[tuple(reversed(f)) for f in faces]
    add(name,m,[v for row in grid for v in row],faces)
def sp(a,p=1):return math.copysign(abs(a)**p,a)
def ell(name,m,center,radii,seg=24,lat=14,rot=None,p=1):
    grid=[]
    for j in range(lat+1):
        a=(j/lat-.5)*(pi-.012)
        r=cos(a)**p
        row=[]
        for i in range(seg):
            t=i*TAU/seg
            v=V((r*sp(sin(t),p)*radii[0],-r*sp(cos(t),p)*radii[1],sp(sin(a),p)*radii[2]))
            if rot is not None:v=rot@v
            row.append(V(center)+v)
        grid.append(row)
    rings(name,m,grid)
def loft(name,m,rows,seg=44,p=1):
    grid=[]
    for z,cx,cy,rx,ry in rows:
        grid.append([(cx+rx*sp(sin(i*TAU/seg),p),cy-ry*sp(cos(i*TAU/seg),p),z) for i in range(seg)])
    rings(name,m,grid)
def lathe(name,m,x,y,rows,n=40):
    loft(name,m,[(z,x,y,r,r) for z,r in rows],n)
def rot(axis,angle):return Matrix.Rotation(angle,3,axis)
def interp(points,n):
    pts=[V(p) for p in points]
    if n<=1:return pts
    def between(a,b,c,d,t):
        return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-3*c+d-a)))
    result=[]
    for i in range(len(pts)-1):
        result.extend(between(pts[max(0,i-1)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)],j/n) for j in range(n))
    return result+[pts[-1]]
def tube(name,m,pts,r,n=8,smooth=1,closed=False,flatten=1.):
    path=interp(pts,smooth)
    radii=[k[0] for k in interp([(q,0) for q in r],smooth)] if type(r) in [list,tuple] else [r]*len(path)
    prev=None
    grid=[]
    for i,a in enumerate(path):
        t=(path[(i+1)%len(path) if closed else min(i+1,len(path)-1)]-path[i-1 if closed else max(i-1,0)]).normalized()
        if prev==None:prev=V((0,1,0)) if abs(t.y)<.97 else V((1,0,0))
        u=(prev-t.dot(prev)*t).normalized()
        v=t.cross(u)
        grid.append([a+radii[i]*(flatten*u*cos(j*TAU/n)+v*sin(j*TAU/n)) for j in range(n)])
        prev=u
    rings(name,m,grid,closed=closed)
def torus(name,m,c,rx,ry,r,s=40,n=8):
    tube(name,m,[(c[0]+rx*sin(i*TAU/s),c[1]-ry*cos(i*TAU/s),c[2]) for i in range(s)],r,n,closed=True)
def bell(t):return exp(-t*t)
def mix(a,b,k):return (1-k)*a+k*b

# Continuous head surface with a broad jawline, cheek planes, orbital sockets,
# supraorbital shelf and fluted chin. Its front also locates all facial details.
profile=[(2.034,.045,.067,-.20),(2.054,.32,.34,-.157),(2.103,.52,.467,-.106),
 (2.185,.652,.57,-.062),(2.31,.739,.644,-.023),(2.52,.79,.677,.000),
 (2.75,.814,.690,.01),(2.99,.81,.69,.021),(3.13,.786,.667,.032),(3.27,.73,.631,.039),
 (3.41,.609,.54,.046),(3.515,.433,.387,.048),(3.577,.231,.211,.048),(3.6,.018,.02,.048)]
def cross(z):
    k=0
    while k<len(profile)-2 and profile[k+1][0]<z:k+=1
    a,b,c,d=profile[max(0,k-1)],profile[k],profile[k+1],profile[min(len(profile)-1,k+2)]
    dz=c[0]-b[0]; t=max(0,min(1,(z-b[0])/dz))
    def f(i):
        L=(c[i]-a[i])/(c[0]-a[0])*dz
        R=(d[i]-b[i])/(d[0]-b[0])*dz
        return b[i]+t*(L+t*(3*(c[i]-b[i])-2*L-R+t*(2*(b[i]-c[i])+L+R)))
    return f(1),f(2),f(3)
def face(x,z):
    w,d,c=cross(z)
    q=abs(x)
    y=c-d*max(0,1-(q/w)**2.62)**(1/2.62)
    y-=.108*bell(x/.457)*bell((z-2.278)/.23)
    y-=.054*bell(x/.306)*bell((z-2.49)/.15)
    y-=.041*bell((q-.49)/.168)*bell((z-2.609)/.153)
    y+=.052*bell((q-.349)/.231)*bell((z-2.81)/.135)
    y-=.054*bell((q-.285)/.22)*bell((z-2.998-.20*q)/.089)
    y-=.058*bell(x/.119)*bell((z-2.81)/.183)
    # Deep vertical folds either side of the cleft.
    if z<2.48:
        for j in range(5):
            xx=j*.102*(1+.46*(z-2.24))
            y+=.023*bell((q-xx)/.018)*bell((z-2.239)/(.134-j*.005))
    return y
def trace(name,m,pts,r,off=.003,n=7,k=4):
    path=interp(pts,k)
    radii=[v[0] for v in interp([(v,0) for v in r],k)] if isinstance(r,list) else r
    tube(name,m,[(x,face(x,z)-off,z) for x,z in path],radii,n)
def sculpt_head():
    grid=[]
    for j in range(101):
        z=2.034+1.566*(.5-.5*cos(j*pi/100))
        w,d,c=cross(z)
        row=[]
        for i in range(152):
            # More vertices on the face than on the back of the head.
            if i<=116:
                t=(i/116-.5)*pi
                x=w*sin(t)
                y=face(x,z)
            else:
                t=(i-116)/36*pi
                x=w*cos(t);y=c+d*sin(t)
            row.append((x,y,z))
        grid.append(row)
    rings('Titan • sculpt',skin,grid)
    for s in [-1,1]:
        ell('Ears',skin,(s*.807,-.008,2.734),(.118,.132,.18),28,16)
        ell('Inner ears',ear,(s*.84,-.116,2.724),(.062,.029,.101),18,10)
        tube('Ear helix',skin,[(s*.842,-.14,2.655),(s*.874,-.141,2.724),(s*.86,-.139,2.789),(s*.82,-.142,2.801)],[.006,.015,.015,.003],8,4)
        # Dimples at either side of the slightly downturned mouth.
        trace('Expression',crease,[(s*.156,2.599),(s*.231,2.563),(s*.306,2.473),(s*.326,2.412)],[.002,.009,.01,.001])
        trace('Cheek planes',skin,[(s*.179,2.597),(s*.26,2.55),(s*.325,2.478),(s*.346,2.416)],[.001,.015,.013,.001],-.006)
        trace('Brow crease',crease,[(s*.031,3.058),(s*.059,3.108),(s*.09,3.135)],[.001,.008,.001])
    # Three shallow forehead wrinkles follow the bald dome.
    for i in range(3):
        pts=[]
        for j in range(17):
            x=(j-8)*(.057-i*.007)
            pts.append((x,3.151+i*.076+.024*cos(6.3*x)+.004*cos(21*x)))
        trace('Forehead',crease,pts,[.001+.0055*sin(j*pi/16) for j in range(17)],-.001,6,1)
    # Massive ridged jaw, individual recessed shadow lines.
    for j in range(-4,5):
        top=2.368-.049*(abs(j)/4)**2
        bottom=2.096+.052*(abs(j)/4)**2
        points=[]
        for l in range(10):
            z=mix(bottom,top,l/9)
            points.append((j*.102*(1+.46*(z-2.24)),z))
        trace('Chin channels',crease,points,[.002+.008*sin(l*pi/9)**.6 for l in range(10)],.006,8,2)
    trace('Lower lip',lip,[(-.239,2.417),(-.162,2.427),(0,2.442),(.162,2.427),(.239,2.417)],[.003,.023,.029,.023,.003],.003,10,6)
    trace('Expression',line,[(-.285,2.411),(-.223,2.45),(-.098,2.477),(0,2.476),(.098,2.477),(.223,2.45),(.285,2.411)],[.004,.012,.014,.014,.014,.012,.004],.009,10,6)
    trace('Underlip',crease,[(-.14,2.385),(0,2.394),(.14,2.385)],[.001,.009,.001])
    # Soft broad nose with two subtle nostril cuts.
    loft('Nose',skin,[(2.576,0,-.72,.034,.027),(2.589,0,-.72,.122,.076),(2.626,0,-.755,.162,.109),(2.671,0,-.75,.154,.112),(2.736,0,-.704,.101,.098),(2.849,0,-.682,.072,.067),(2.953,0,-.661,.042,.044)],32,.86)
    for s in [-1,1]:
        ell('Nostrils',crease,(.095*s,-.831,2.612),(.034,.009,.014),16,8,rot('Y',s*.24))
def expression():
    global group
    group='Head'
    for s in [-1,1]:
        x=.354*s
        ell('Eyes',white,(x,-.608,2.818),(.199,.117,.149),36,22,rot('Y',-.14*s))
        x+=.019
        ell('Iris border',black,(x,-.716,2.819),(.122,.035,.132),32,18)
        ell('Iris',cacao,(x,-.73,2.82),(.106,.03,.119),28,16)
        ell('Iris • amber',honey,(x,-.742,2.801),(.085,.02,.091),24,14)
        ell('Pupils',black,(x,-.75,2.84),(.089,.024,.103),28,16)
        ell('Catchlights',spark,(x-.037,-.774,2.891),(.03,.01,.028),16,10)
        ell('Catchlights',spark,(x+.04,-.771,2.82),(.012,.006,.012),12,8)
        tube('Upper eyelid',brow,[(s*.169,-.688,2.861),(s*.257,-.706,2.926),(s*.419,-.688,2.965),(s*.512,-.662,2.93),(s*.55,-.628,2.883)],[.004,.017,.019,.013,.002],8,4)
        trace('Eyebrows',brow,[(s*.086,3.001),(s*.145,3.021),(s*.278,3.066),(s*.442,3.105),(s*.592,3.08)],[.01,.042,.046,.032,.004],.021,12,5)
    group='Spectacles'
    # The frame curves around the head, with separate lens insets.
    def gy(x):return -.829+.136*(abs(x)/.71)**2.75
    for s in [-1,1]:
        pts=[]
        for j in range(64):
            t=j*TAU/64
            x=s*.37+.296*sp(sin(t),.48)
            z=2.823-.18*sp(cos(t),.48)+.033*(abs(x)-.37)
            pts.append((x,gy(x),z))
        tube('Optical frames',acetate,pts,[.022+.008*(p[2]>2.86) for p in pts],10,closed=True)
        # Subtly tinted, low-opacity lenses. Avoid any transmissive render pass.
        glasspoints=[(.37*s,gy(.37)+.012,2.823)]+[(x,y+.004,z) for x,y,z in pts]
        add('Lenses',lens,glasspoints,[(0,j+1,(j+1)%len(pts)+1) for j in range(64)])
        ell('Hinges',acetate,(s*.69,-.694,2.935),(.054,.049,.05),16,10,p=.6)
        ell('Rivets',zipper,(s*.692,-.742,2.943),(.019,.009,.011),12,8)
        tube('Arms',acetate,[(.687*s,-.682,2.937),(.773*s,-.539,2.932),(.814*s,-.319,2.923),(.838*s,-.073,2.91),(.843*s,.096,2.869),(.837*s,.15,2.799)],[.03,.028,.023,.02,.021,.016],10,4)
    tube('Bridge',acetate,[(-.076,-.833,2.888),(-.038,-.847,2.91),(0,-.85,2.915),(.038,-.847,2.91),(.076,-.833,2.888)],.022,12,4)

# Panelled down jacket. The front edges open around a grey hoodie.
def outerwear():
    global group
    group='Hoodie'
    loft('Sweatshirt',gray,[(.96,0,.018,.45,.329),(.979,0,.018,.59,.392),(1.02,0,0,.615,.419),(1.17,0,0,.616,.424),(1.48,0,0,.605,.44),(1.89,0,0,.58,.411),(2.102,0,.011,.457,.35),(2.181,0,0,.34,.302)],44,.83)
    torus('Waistband',hood,(0,0,1.058),.62,.428,.012)
    ell('Hood',gray,(0,.239,2.031),(.803,.491,.414),36,18,p=.86)
    tube('Hood edge',hood,[(.755*sin(i*TAU/56),.153-.504*cos(i*TAU/56),2.125-.136*cos(i*TAU/56)) for i in range(56)],.091,12,closed=True)
    group='Down jacket'
    for s in [-1,1]:
        # One padded half, wrapping to the centre back. Each chamber is
        # rounded on the outside and darkened with a recessed channel.
        def shellpos(z,a,depth=0):
            width=.73+.036*bell((z-1.32)/.287)-.026*bell((z-1.55)/.158)-.08*max(0,(z-1.955)/.244)**2
            phi=.386+.074*bell((z-1.02)/.141)+.135*bell((z-2.13)/.22)
            t=mix(phi,pi+.015,a)
            return V((s*(width+depth)*sin(t),.018-(.522+depth)*cos(t),z))
        for k in range(4):
            base=1.015+k*.277
            grid=[]
            sample=[(.00,-.024),(.05,.005),(.18,.036),(.42,.053),(.72,.047),(.9,.021),(1.,-.015)]
            for p,d in sample:
                row=[]
                for i in range(27):
                    a=i/26
                    z=base+p*.277+.022*sin(pi*a)-.022*cos(pi*a*3+.81*k)*sin(pi*(k+p)/4)
                    if k==3:z+=p*.112*sin(pi*a)
                    row.append(shellpos(z,a,d))
                for i in range(26,-1,-1):
                    a=i/26;z=base+p*.277
                    row.append(shellpos(z,a,-.105))
                grid.append(row)
            rings('Quilted panels',graphite if k!=2 else shell,grid,reverse=s<0)
        # Metallic zipper track and short pulls.
        track=[shellpos(1.025+j*.034,0,.036) for j in range(34)]
        tube('Zip binding',seam,track,.036,8)
        tube('Zip tape',stitch,[p+V((-.017*s,-.021,0)) for p in track],.012,6)
        for j in range(0,34,1):
            a=track[j]
            ell('Zip teeth',zipper,(a.x-.026*s,a.y-.03,a.z),(.016,.013,.008),8,4,p=.6)
        if s==1:
            p=track[3]+V((0,-.035,0))
            ell('Zip slider',zipper,p,(.036,.017,.044),12,7,p=.55)
            tube('Zip pull',zipper,[p,p+V((.004,-.027,-.037)),p+V((.03,-.034,-.106))],.015,7)
        # Collar and a discrete diagonal welt pocket.
        tube('Standing collar',shell,[(s*.376,-.357,1.917),(s*.57,-.284,2.061),(s*.695,-.132,2.163),(s*.742,.09,2.178),(s*.515,.417,2.158)],[.074,.087,.102,.107,.075],12,5)
        welt=[shellpos(1.137+j*.022,.309-j*.011,.051) for j in range(11)]
        tube('Slash pockets',seam,welt,.023,8)
        tube('Pocket edge',stitch,[p+V((s*.021,.003,.008)) for p in welt],.006,6)

        # Tucked elbows and bent sleeves. A continuous centreline with
        # varying radii makes the elbow and the padded cuffs overlap softly.
        points=[(.578,.03,1.998),(.733,-.032,1.961),(.816,-.088,1.834),(.861,-.157,1.664),(.858,-.223,1.534),(.828,-.306,1.463),(.749,-.456,1.448),(.616,-.603,1.475),(.487,-.73,1.528),(.364,-.828,1.571)]
        points=[V((x*s,y,z)) for x,y,z in points]
        path=interp(points,6)
        cuts=[0,14,26,39,51]
        for k,(a,b) in enumerate(zip(cuts,cuts[1:])):
            seg=path[a:b+1]
            radii=[.2+.031*bell((a+j-15)/22)+.044*abs(sin(pi*j/(len(seg)-1)))**.67-.034*((a+j)/51)**3 for j in range(len(seg))]
            if k==0:radii[:6]=[.028,.121,.186,.221,.241,.257]
            tube('Padded sleeves',graphite if k%2 else shell,seg,radii,24)
            if k>0: tube('Sleeve channels',seam,path[a-1:a+2],.205 if k<3 else .19,24)
        tube('Knitted cuffs',hem,path[49:55],[.166,.183,.18,.177,.165,.133],24)
        tube('Cuff trim',stitch,path[51:53],.184,24)
def knitwear():
    global group
    group='Wool scarf'
    # Long hanging end, sculpted with vertical corduroy-like knitted ribs.
    tail=[(1.146,.054,-.57,.191,.053),(1.168,.053,-.577,.201,.07),(1.235,.054,-.578,.207,.075),(1.396,.047,-.554,.197,.075),(1.624,.035,-.548,.172,.074),(1.837,.028,-.552,.169,.081),(2.038,-.045,-.53,.179,.086)]
    loft('Scarf • drape',ivory,tail,28,.51)
    for i in range(-7,8):
        t=i/8
        path=[(x+rw*t,y-rd*(1-abs(t)**4)**.25,z) for z,x,y,rw,rd in tail]
        tube('Knit ribs',rib,path,.007,6,2)
        x,y,z=path[0]
        tube('Fringe',rib if i%2 else ivory,[(x,y+.02,z+.028),(x,y+.018,z-.016),(x+.009*sin(i*4),y+.011,z-.06),(x+.013*sin(i*5),y+.026,z-.102+.011*sin(i))],[.014,.012,.012,.009],7,3)
    # Crossed rolls. Top edge stays tucked under the jaw.
    for s in [-1,1]:
        path=[(s*.025,.555,2.063),(s*.473,.446,2.092),(s*.683,.067,2.107),(s*.643,-.279,2.046),(s*.415,-.478,1.992),(s*.212,-.557,1.934),(-s*.039,-.591 if s>0 else -.487,1.883),(-s*.15,-.541 if s>0 else -.427,1.83)]
        rr=[.159,.185,.164,.158,.147,.144,.135,.107]
        tube('Scarf • loop',ivory,path,rr,20,6)
        # Short, subtly raised knitted ridges follow the changing neckline.
        curve=interp(path,7)
        radius=interp([(r,0) for r in rr],7)
        for k in range(2,len(curve)-1):
            tang=(curve[k+1]-curve[k-1]).normalized()
            u=tang.cross(V((0,0,s))).normalized()
            if u.dot(curve[k].xy.to_3d())<0:u.negate()
            v=tang.cross(u)
            p=curve[k]
            tube('Scarf • ribbing',rib,[p+(radius[k][0]-.002)*(u*cos(a*.235)+v*sin(a*.235)) for a in range(-5,6)],.0065,5)
    ell('Leather label',leather,(.192,-.643,1.242),(.048,.011,.063),12,8,p=.42)
    ell('Brass stud',brass,(.192,-.656,1.268),(.012,.005,.012),12,7)

def drink():
    global group
    group='Takeaway'
    cy=-.857
    lathe('Takeaway cup',cup,0,cy,[(1.343,.124),(1.348,.141),(1.362,.144),(1.391,.145),(1.812,.191),(1.825,.191)])
    lathe('Cinnamon band',coffee,0,cy,[(1.399,.149),(1.416,.156),(1.71,.19),(1.728,.186)])
    lathe('Paper sleeve',kraft,0,cy,[(1.422,.16),(1.433,.163),(1.674,.191),(1.701,.192)])
    lathe('Lid • lower lip',cup,0,cy,[(1.786,.199),(1.795,.209),(1.817,.208),(1.826,.19),(1.855,.184),(1.862,.168)])
    torus('Lid • seal',ivory,(0,cy,1.786),.202,.202,.006)
    torus('Lid • lip',cup,(0,cy,1.856),.166,.166,.011)
    ell('Sip hole',black,(.023,cy-.142,1.862),(.05,.012,.004),14,6)
    group='Hands'
    for s in [-1,1]:
        # Thumb follows the upper edge, the four fingers curl around the cup.
        ell('Palm',skin,(s*.264,-.882,1.555),(.157,.153,.169),24,16,rot('Y',-.115*s),.87)
        for k in range(4):
            z=1.647-k*.069-.009*(s<0)
            x=.047+.029*abs(k-1)+.028*(s<0)
            rad=.046-k*.0026
            ext=.013*(s>0)
            pts=[(s*.294,-.887,z+.007),(s*.264,-.958,z-.003),(s*.19,-1.015,z),(s*x,-1.053+(.01*k)-ext,z+.015)]
            tube('Fingers',skin,pts,[rad*1.28,rad*1.28,rad*1.1,rad],12,4)
            ell('Fingers',skin,pts[-1],(rad,rad,rad),12,8)
        pts=[(s*.303,-.881,1.628),(s*.263,-.923,1.678),(s*.203,-.96,1.717),(s*.132,-1.018,1.714)]
        tube('Thumb',skin,pts,[.069,.074,.062,.054],14,5)
        ell('Thumb',skin,pts[-1],(.055,.055,.053),14,10)

def assemble():
    sculpt_head();expression();outerwear();knitwear();drink()
    from denim import make_legs
    make_legs()
    groups={}
    def section(label):
        if label not in groups:
            col=bpy.data.collections.new(label)
            scene.collection.children.link(col)
            groups[label]=col
        return groups[label]
    scale=.1
    for ob in list(scene.objects):
        if ob.type=='MESH':
            for col in list(ob.users_collection):col.objects.unlink(ob)
            section('Denim and sneakers').objects.link(ob)
            ob.data.transform(Matrix.Scale(scale,4))
    for (label,name,m),(vertices,faces) in parts.items():
        me=bpy.data.meshes.new(name)
        me.from_pydata(vertices,[],faces)
        me.update()
        for p in me.polygons:p.use_smooth=len(p.vertices)<=4
        me.materials.append(mats[m])
        ob=bpy.data.objects.new(name,me)
        section(label).objects.link(ob)
        if label in ['Head','Spectacles']:
            center=V((0,0,2.302))
            me.transform(Matrix.Translation(center) @ rot('Z',.156).to_4x4() @ rot('X',-.048).to_4x4() @ Matrix.Translation(-center))
        me.transform(Matrix.Scale(scale,4))
        me.update()
    for m in mats.values():
        m.use_nodes=True
        shader=m.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=m.diffuse_color
        shader.inputs['Roughness'].default_value=m.roughness
        shader.inputs['Metallic'].default_value=m.metallic
        if m.name==lens:
            shader.inputs['Alpha'].default_value=.067
            m.surface_render_method='BLENDED'
    print('Objects:',len(scene.objects),'Triangles:',sum(len(o.data.loop_triangles) for o in scene.objects),flush=True)
    return groups
def bake():
    random.seed(16)
    vs=[];fs=[]
    objects=[o for o in scene.objects if o.type=='MESH' and o.data.materials[0].name!=lens]
    for o in objects:
        k=len(vs)
        vs.extend([v.co.copy() for v in o.data.vertices])
        fs.extend([tuple(i+k for i in f.vertices) for f in o.data.polygons])
    tree=BVHTree.FromPolygons(vs,fs)
    count=20
    rays=[V(((1-z*z)**.5*cos(i*2.39996),(1-z*z)**.5*sin(i*2.39996),z)) for i in range(count) for z in [(i+.5)*2/count-1]]
    for o in objects:
        me=o.data
        if me.materials[0].name in (black,spark,white,cacao,honey,crease,brow,line): continue
        col=me.color_attributes.new(name='AO',type='BYTE_COLOR',domain='POINT')
        me.color_attributes.active_color=col
        for i,v in enumerate(me.vertices):
            n=v.normal
            pos=v.co+n*.00021
            occ=0
            for f in rays:
                t=n.dot(f)
                hit=tree.ray_cast(pos,f if t>0 else -f,.029)[3]
                if hit is not None:occ+=(1-hit/.029)*abs(t)*1.75
            shade=max(.37,1-.65*occ/count)
            col.data[i].color=(shade,shade,shade,1)
    print('Vertex AO baked',flush=True)
def studio():
    c=bpy.data.collections.new('Studio • excluded from GLB')
    scene.collection.children.link(c)
    def aim(obj,point):
        obj.rotation_euler=(V(point)-obj.location).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.objects.new('Portrait',bpy.data.cameras.new('Portrait'))
    c.objects.link(cam)
    cam.data.type='ORTHO';cam.data.ortho_scale=.436;cam.data.clip_start=.001
    cam.location=(-.25,-1.22,.452);aim(cam,(0,-.009,.182))
    scene.camera=cam
    for name,loc,energy,color,size in [
        ('Warm softbox',(-.38,-.47,.63),6.9,(1,.82,.68),.37),
        ('Sky bounce',(.36,-.4,.39),3.25,(.60,.76,1.0),.32),
        ('Streetlight',(.264,.24,.53),9.2,(1,.64,.32),.235),
        ('Blue rim',(-.36,.19,.31),4.1,(.41,.62,1),.225)]:
        d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color
        obj=bpy.data.objects.new(name,d);c.objects.link(obj);obj.location=loc;aim(obj,(0,0,.196))
    scene.world=bpy.data.worlds.new('Blue hour')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.23,.274,.38,1)
    scene.render.engine='CYCLES';scene.cycles.samples=18
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=4
    scene.render.resolution_x=1008;scene.render.resolution_y=1200
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.exposure=-.36
    scene.view_settings.look='AgX - Medium High Contrast'
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.region_3d.view_distance=.58;v.region_3d.view_location=(0,0,.184)
            v.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            v.clip_start=.0001
            v.shading.color_type='MATERIAL'
            v.overlay.show_overlays=False
def output():
    groups=assemble()
    if '--fast' not in sys.argv:bake()
    # Export mesh data only. Keep the detailed production file fully editable.
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'Winter-Thanos.glb'),export_format='GLB',export_yup=True,
        export_animations=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_apply=True)
    studio()
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'Winter-Thanos.blend'))
    if '--render' in sys.argv:
        scene.render.filepath=str(ROOT/'Winter-Thanos.png')
        bpy.ops.render.render(write_still=True)
if __name__=='__main__':output()

