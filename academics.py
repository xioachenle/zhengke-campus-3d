"""Reference-based reconstruction of ZIT's teaching courtyard and maker centre.
The shared Blender primitives and vertex AO baker are also used by library.py."""
from pathlib import Path
import os, math, random, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
random.seed(32)
from masonry import bake, box, groups
def winrow(x,y,z,n,w,h,frame='Warm',deep=False):
    box(x,y,z,n*w,h,.23,'Glass')
    for i in range(n+1):
        box(x+w*(i-n/2),y,z+.21,.18 if i%2==0 else .068,h,.45 if deep and i%2==0 else .12,frame)
    for j in range(1,math.ceil(h/1.78)):
        box(x,y-h/2+j*1.78,z+.16,n*w,.067,.09,'Metal')
    for s in [-1,1]:box(x,y+s*h/2,z+.12,n*w,.19,.52,frame)
# A through passage with an open rectangular skylight over the upper balcony.
X=101;Z=-212
def b(x,y,z,w,h,d,m='Warm'):box(X+x,y,Z+z,w,h,d,m)
b(0,4.86,-5,34,.97,11);b(0,9.3,-6.8,33,8.4,6)
winrow(X,9.7,Z-3.52,24,1.32,8.6,'Warm',True)
for k in range(-6,7):
    b(k*2.54,9.5,-2.84,.31,8.6,1.42)
    if k%2:b(k*2.54,2.2,-2.5,.51,4.4,.58)
b(0,9.6,-2,3.95,9.38,1.7)
b(0,13.66,-5,33,.58,10)
b(0,17.8,-7.18,34,.75,8)
b(0,17.8,.24,34,.75,.63)
for j in range(-5,6):
    b(j*2.16,17.86,-1.63,.29,.59,3.76)
    if j%2==0:b(j*2.16,15.62,-3.43,.37,4,.46)
for j in range(-40,41):b(j*.376,14.49,-.2,.045,1,.045,'Metal')
b(0,15,-.2,30.15,.085,.085,'Metal')
for s in [-1,1]:
    b(14*s,17.8,-1.6,6,.75,3.4)
    b(16*s,9,-4.3,1.37,18.32,10.3)
    b(18*s,9,1.5,.68,18,12.8)
    b(25*s,9,-5,13.6,18,14.8)
    b(23*s,10.1,2.55,1.7,12,.28,'Glass')
    b(25*s,18.14,-5,14,.37,15.2)
    # courtyard red wings with recessed ribbon bands and corner piers
    b(23.6*s,9.5,-33,13,19,42,'Brick')
    for z in [-13,-53]:
        b(23.6*s,9.9,z,13.6,19.8,.88)
    b(23.6*s,19.2,-33,13.7,.61,42.5)
    for j in range(5):
        h=2+3.6*j
        for side in [-1,1]:
            x=(23.6+6.58*side)*s
            b(x,h,-33,.2,2.22,39,'Glass')
            b(x,h+.62,-33,.28,.06,39,'Metal')
            b(x,h-1.13,-33,.42,.19,39)
            for i in range(25):b(x,h,-51+i*1.5,.31,2.24,.095,'Metal')
            for i in range(9):b(x,h,-51+i*4.5,.38,2.7,.81,'Brick')
# Courtyard gallery
for h in [.23,4.23,8.23,12.23]:b(0,h,-52,35,.55,6.6)
b(0,5.8,-54.6,36,11.6,1)
winrow(X,6.1,Z-50.3,24,1.42,2.96,'Warm')
for i in range(-3,4):b(5.53*i,6,-49.23,.51,12,.52)
for k in range(-45,46):b(k*.36,9,-49.2,.045,1.13,.045,'Metal')
b(0,9.62,-49.2,33,.075,.075,'Metal')
# Makers centre: a recessed colonnade and upside-down L-shaped brick portal.
X=286;Z=-23
b(0,10,-14,73,20,16,'Copper')
winrow(X,3.15,Z-5.7,48,1.48,6.24,'Metal')
b(0,8.5,-4.8,72,.82,7.2)
b(0,20.35,-12.9,74,.62,18,'Copper')
for s in [-1,1]:
    b(32.33*s,12,-8,3.4,24.1,18,'Copper')
    b(32.33*s,13,.97,2.24,16,.33,'Glass')
    for i in range(3):b(32.33*s,8.4+4.25*i,1.19,2.35,.13,.2,'Metal')
    for j in range(6):
        b((10+j*3.9)*s,4.15,-1.94,.5,8.32,.5)
    for j in range(3):
        y=10.65+j*3.84
        winrow(X+19*s,y,Z-5.79,16,1.34,2.23,'Metal')
        for k in range(9):b((8.3+k*2.68)*s,y,-5.55,.91,2.93,.49,'Copper')
    for i in [14.45,23.43]:
        b(i*s,14.13,-5.19,1.56,11.62,1.53)
        b(i*s,14.3,-4.37,1.16,10.32,.18,'Spandrel')
        for j in range(3):b(i*s,10+j*3.7,-4.2,1.01,.75,.27,'Metal')
    b(36*s,11,-13,4.2,22,18,'Copper')
    b(27*s,20.92,-13,8,1.3,6,'Granite')
    for k in range(5):b((24+k*1.44)*s,21.6,-13,1.21,.13,5.6,'Glass')
b(-5.44,13,-2,8.56,26,7.61,'Copper')
b(4.35,23.97,-2,11.25,4.06,7.61,'Copper')
b(4.4,10.95,-4.87,11.1,21.9,3.5,'Spandrel')
winrow(X+4.34,10.91,Z-1.63,10,1.096,21.82,'Metal')
for i in range(8):b(.14+i*1.2,24.08,1.89,.59,2.02,.19,'Glass')
for i in range(10):b(-9.05+i*.8,3,1.94,.26,2.22,.21,'Spandrel')
b(3.4,1.84,-1.14,5.69,3.59,.71,'Spandrel')
b(3.4,3.7,-.48,6.3,.33,2.6)
for i in range(5):b(.6+i*1.4,1.65,-.69,.11,3.3,.18,'Warm')
b(0,20.45,-20,71,.61,3,'Warm')
for j in range(5):winrow(X,2.2+j*3.8,Z-22.2,50,1.37,2.54,'Warm')
b(0,20.9,-20,57,.45,1,'Granite')
for i in range(4):b(-20+i*13.25,21.45,-11,9,2.15,6.5,'Warm')
bake('Academics',dict(Warm='e7e4d7',Metal='72818a',Glass='5394b3',Brick='a5432d',Copper='be5229',Granite='988871',Spandrel='22394c'),samples=6,bevel=False)

