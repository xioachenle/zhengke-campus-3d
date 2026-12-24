"""Build the library and clock tower in Blender. Local axes: x north, y west, z up."""
import math, os, bpy, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
random.seed(9)
from masonry import box,bake,groups
def glazing(x,z,w,base,h,n,rows):
    box(x,base+h/2,z,w,h,.25,'Glass')
    for j in range(n+1):
        box(x-w/2+w*j/n,base+h/2,z+.18,.085,h,.17,'Metal')
    for j in range(rows):
        f=base+h*j/rows
        box(x,f+.32,z+.16,w,.62,.1,'Spandrel')
        box(x,f+.7,z+.27,w,.16,.23,'Ivory')
        box(x,f+h/rows-.83,z+.17,w,.09,.14,'Metal')
# Podium, entrance and the bridge between book stacks
box(0,2.28,-26,126,4.56,52,'Granite')
box(0,4.57,-22,126,.16,52,'Ivory')
box(0,12,-41,75,15,19)
glazing(0,-31.3,74,4.5,14.7,52,4)
box(0,19.6,-40,78,1.1,21,'Ivory')
for x in range(-36,37,6): box(x,12,-30.92,.45,15,1)
for k in range(24):
    a=k*math.pi/24
    box(15,18.6,-26,18,.26,1.27,'Terracotta',a)
for k in range(2):
    box(15+(-1 if k else 1)*8.89,11.5,-29, .4,14,6,'Terracotta')
for k in range(25):
    a=(k-12)*math.pi/25
    for j in range(4):
        t=6.4+j*3.5
        for y,h,m in [(t,3.5,'Terracotta'),(t+.93,.81,'Glass'),(t+1.38,.09,'Metal')]:
            r=9 if m=='Terracotta' else 9.15 if m=='Glass' else 9.25
            box(15+r*math.sin(a),y,-27+r*math.cos(a),1.19,h,.4,m,a)
for sign in [-1,1]:
    x=sign*49
    box(x,13.15,-25,28,17.7,46)
    for j in range(3):
        box(x,22.7,-11-j*12,21,.39,6,'Granite')
        for i in range(9):box(x-9.2+2.3*i,23,-11-j*12,2,.42,5,'Glass')
    box(x,21.9,-25,29,1.25,48,'Ivory')
    box(x,12,-1,27,14,4)
    glazing(x,1.08,27,4.65,14,18,4)
    glazing(x,-1.85,27,18.6,3.05,16,1)
    glazing(x,-48.2,28,4.5,16.8,18,5)
    for j in range(13):
        xx=x+sign*(j-6)*2.19
        box(xx,11.55,2,.44,14,2.75,'Ivory')
        box(xx,11.7,3.38,.14,14,.11,'Metal')
    box(sign*54.7,18.8,1.4,20,.59,6,'Ivory')
    box(sign*40.6,13.35,1.58,8.1,18.2,4.22)
    for j in range(22):
        box(sign*63.16,12.6,-3.2-j*2.05,.32,15.7,1.72,'Glass')
        box(sign*63.44,12.6,-3.98-j*2.05,1.3,16,.37,'Ivory')
    for j in range(5):box(sign*63.35,5.1+3.41*j,-25,.51,.47,45,'Ivory')
    for j in range(5):box(sign*34,13,-6-j*4,2.2,17,1.7,'Ivory')
    box(sign*34,13,-17,1.6,11,27)
    for i in range(26):
        h=(i+1)*4.65/26
        box(sign*15,h/2,14-i*.385,10,h,.405,'Step')
        box(sign*20.45,h/2+.22,14-i*.385,.88,h+.44,.4,'Ivory')
    box(sign*24,2.35,7,7,4.7,9)
# Fly roof and colonnade
for x in [-34,-28,-20,-12,-4,4,12,20,28,34]:
    box(x,13,-.75,1.04,17,1.9,'Ivory')
    box(x,5,-.75,1.34,.73,2.24)
    box(x,21,-.75,1.32,.7,2.3)
box(0,21.78,-2,103,1.49,10)
box(0,22.52,-2,104,.21,10.2,'Ivory')
box(0,20.91,-2,85,.29,9,'Bronze')
for x in range(-30,31,4):box(x,20.65,-2,.19,.33,8,'Ivory')
# Clock tower
for x in [31,37.3]:
    for z in [6.2,12.5]:
        box(x,23.7,z,1.12,46,1.15,'Ivory')
        box(x,23.7,z+.57,.52,45,.08,'Sandstone')
for h in [11.1,17,38.4,43.3,46.45]:
    box(34.15,h,9.35,7.1,.83,7.19)
box(34.15,40.97,9.35,6.98,4.92,7.12,'Ivory')
box(34.15,14,9.4,7.65,6.58,7.84,'Granite')
box(34.15,14,13.4,6.87,5.17,.2,'Glass')
box(34.15,48.9,9.3,.14,5,.14,'Metal')
# Atrium stairs and planted bed
for i in range(9):
    box(0,.11+i*.195,14-i*.39,20,.23,.4,'Step')
box(0,1,6.6,20,2.1,8.6,'Granite')
for i in range(8):box(0,2.1+i*.33,10.6-i*.9,18,.34,.92,'Garden')
colors=dict(Sandstone='e6c79c',Ivory='fff0d7',Glass='497491',Metal='4d5456',Terracotta='c4402b',Spandrel='305168',Granite='b69c80',Step='ded6c8',Bronze='896545',Garden='acc44d')
bake("Library",colors)
