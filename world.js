import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {garden} from './vegetation.js'
import {landmarks} from './landmarks.js'
import {sports} from './sports.js'
import {district} from './district.js'
import {eastGate} from './gate.js'
import {createClimate,skyShader,glassShader} from './climate.js'
import {sunPosition,bakeSunlight} from './sunlight.js'
import academics from './academics.glb'
import library from './library.glb'
import font from './name.font'
const PI=Math.PI,TAU=PI*2,V=T.Vector3,C=T.Color
let seed=71281
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function range(a,b){return a+(b-a)*rand()}
export const scene=new T.Scene(),blocks=[],plots=[],roads=[],trees=[]
const obj=new T.Object3D(),cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),cylinder=new T.CylinderGeometry(1,1,1,12),bush=new T.IcosahedronGeometry(1,0),base=new T.MeshLambertMaterial(),solid=new T.MeshBasicMaterial(),batches=new Map()
function item(geo,mat,x,y,z,w,h,d,color,ry=0,rx=0,rz=0,cast=true){
  const key=[geo.id,mat.id,cast,Math.floor((x+100)/206),Math.floor((z+110)/244)].join('_')
  if(!batches.has(key))batches.set(key,{geo,mat,cast,items:[]})
  obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
  batches.get(key).items.push([obj.matrix.clone(),new C(color)])
}
function flush(){
  for(let {geo,mat,cast,items} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length)
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    mesh.castShadow=cast;mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh)
  }
  batches.clear()
}
function box(x,y,z,w,h,d,color,mat=base,rot=0,cast=true){item(cube,mat,x,y,z,w,h,d,color,rot,0,0,cast)}
function block(x,z,w,d){blocks.push([x,z,w/2,d/2])}
function canvas(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d'),w,h)
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function panel(map,x,y,z,w,h,ry=0,rx=0,lit=false){
 const o=new T.Mesh(plane,new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({map,transparent:true,depthWrite:false}))
 o.position.set(x,y,z);o.rotation.set(rx,ry,0,'YXZ');o.scale.set(w,h,1);o.receiveShadow=true;scene.add(o);return o
}
function textMap(t,vertical=false,fg='#fff',brush=false){
 const a=200,b=(brush?250:210)*t.length
 return canvas(vertical?a:b,vertical?b:a,(g,w,h)=>{
 g.textAlign='center';g.textBaseline='middle';g.font=brush?'174px calligraphy, KaiTi, serif':'bold 150px Microsoft YaHei,sans-serif'
 let n=t.length
 for(let i=0;i<n;i++){
 let x=vertical?w/2:w*(i+.5)/n,y=(vertical?h*(i+.5)/n:h/2)+9
 if(brush){
 g.shadowColor='#372416b8';g.shadowBlur=8;g.shadowOffsetY=9;g.shadowOffsetX=5
 g.fillStyle='#6b3415';g.fillText(t[i],x+2,y+4);g.shadowColor='transparent'
 let grad=g.createLinearGradient(0,y-88,0,y+74)
 ;['#fff4ac','#ffcf47','#bd741c','#f7ba35','#9c5811'].forEach((col,i)=>grad.addColorStop(i/4,col))
 g.fillStyle=grad;g.strokeStyle='#a45d0d';g.lineWidth=2;g.strokeText(t[i],x,y)
 }else g.fillStyle=fg
 g.fillText(t[i],x,y)
 }
 })
}
function noise(g,w,h,amount){
 let p=g.getImageData(0,0,w,h)
 for(let i=0;i<p.data.length;i+=4){let d=(rand()+rand()-1)*amount;for(let j=0;j<3;j++)p.data[i+j]+=d}
 g.putImageData(p,0,0)
}
const material=map=>new T.MeshLambertMaterial({map})
function surface(type){
 return canvas(512,512,(g,w,h)=>{
 g.fillStyle={grass:'#789648',tile:'#d4cec1',stone:'#e0d9ce',road:'#747884',pink:'#c86756'}[type];g.fillRect(0,0,w,h)
 if(type=='tile'||type=='stone'){
 let step=type=='tile'?64:128
 for(let i=0;i<512;i+=step)for(let j=0;j<512;j+=step/2){
 g.fillStyle='rgba(83,76,63,'+range(.01,.122)+')';g.fillRect(i,j,step,step/2)
 g.fillStyle='#49382a65';g.fillRect(i,j,step,1);g.fillRect(i,j,1,step/2)
 g.fillStyle='#ffffffa0';g.fillRect(i+1,j+1,step-2,1)
 }}
 if(type=='grass')for(let i=0;i<25000;i++){
 g.fillStyle=rand()<.5?'#466c293b':'#cdde6077';g.fillRect(rand()*512,rand()*512,1.5,rand()*7)}
 noise(g,w,h,type=='grass'?53:25)
 })
}
const maps={}
function floor(x,z,w,d,y,type,repeat=8){
 if(!maps[type])maps[type]=surface(type)
 let t=maps[type].clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(w/repeat,d/repeat);t.needsUpdate=true
 let o=new T.Mesh(plane,material(t));o.position.set(x,y,z);o.rotation.x=-PI/2;o.scale.set(w,d,1);o.receiveShadow=true;scene.add(o)
}
function road(x,z,w,d){
 roads.push([x,z,w,d])
 box(x,-.055,z,w+2.75,.104,d+2.75,0xd6d2c5,base,0,false)
 floor(x,z,w,d,.016+(w>d?.009:0),'road',10)
}
function sky(){
 const lut=Float32Array.from({length:65536},()=>rand())
 function fb(x,y){
 let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 const r=(x,y)=>lut[(x&255)+(y&255)*256]
 return (r(i,j)*(1-u)+r(i+1,j)*u)*(1-v)+(r(i,j+1)*(1-u)+r(i+1,j+1)*u)*v
 }
 const cloud=canvas(1536,768,(g,w,h)=>{
 const p=g.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let a=x*.008,b=y*.014,s=0,k=.5
 for(let f=0;f<7;f++){s+=k*fb(a,b);k*=.53;a=a*2.04+22;b=b*2.06}
 let i=4*(y*w+x);p.data[i]=s*255;p.data[i+1]=fb(x*.025,y*.04)*255;p.data[i+3]=255
 }g.putImageData(p,0,0)
 })
 cloud.colorSpace=T.NoColorSpace;cloud.wrapS=cloud.wrapT=T.MirroredRepeatWrapping
 const m=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,uniforms:{tex:{value:cloud}},
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
 fragmentShader:skyShader})
 const s=new T.Mesh(new T.SphereGeometry(1100,32,20),m);s.frustumCulled=false;s.renderOrder=-10;scene.add(s)
 scene.fog=new T.FogExp2(0xc5e1f5,.00253)
 scene.add(new T.HemisphereLight(0xfffaff,0xb6c7e7,1.63))
 const light=new T.DirectionalLight(0xfff2da,2.53)
 light.castShadow=true;light.shadow.mapSize.set(2048,2048)
 Object.assign(light.shadow.camera,{left:-96,right:96,top:96,bottom:-96,near:2,far:410})
 light.shadow.bias=-.00015;light.shadow.normalBias=.034;light.shadow.radius=2
 scene.add(light,light.target)
 return light
}
function facades(){
 let clock=canvas(512,512,(g,w,h)=>{
 g.fillStyle='#fffae3';g.fillRect(0,0,w,h);g.translate(256,256)
 for(let i=0;i<60;i++){g.fillStyle='#443833';g.fillRect(-4,-242,i%5?5:13,i%5?15:48);g.rotate(TAU/60)}
 for(let a of [-1,.99]){g.save();g.rotate(a);g.fillRect(-8,-(a<0?121:178),16,193);g.restore()}
 })
 panel(clock,34.15,40.97,13,4.4,4.4);panel(clock,30.6,40.97,9.35,4.4,4.4,-PI/2)
 panel(textMap('图书馆',true,'',true),-40.6,14.6,3.77,4.75,13.75)
 panel(textMap('郑州科技学院',false,'',true),0,1.97,122.57,17.3,1.83)
 block(0,-21,127,52);block(0,9,58,10.8);block(34,9.4,7.6,7.7)
 plots.push([0,-24,127,49,'图书馆'])
}
function plaza(){
 floor(0,0,1800,1600,-.05,'grass',12)
 road(0,154,1100,17);road(0,38,760,10);road(0,-62,775,10)
 for(let x of [-382,-257,213,372])road(x,-64,10,422)
 road(-80,41.5,10,207);road(80,-22,10,334)
 for(let z of [66,5,-116,-176,-238])road(-321,z,122,6)
 road(-319,-67,5,348)
 road(-241,-99,6,300)
 road(292,77,158,6)
 road(-87,-206,599,12);road(294,-182,151,8);road(0,-278,770,10)
 floor(0,90,93,110,.023,'tile')
 floor(0,17,151,34,.026,'tile')
 floor(0,147,170,13,.029,'tile')
 for(let i of [-1,1]){
  road(23*i,93,12,106)
  floor(23*i,94,13,101,.034,'road')
  for(let j of [-1,1])box(23*i+j*5.8,.043,94,.12,.014,100,0xf9edd0,base,0,false)
  for(let j=0;j<13;j++)box(23*i,.041,48+j*7.5,.16,.013,3.5,0xffedb7,base,0,false)
  for(let j=0;j<12;j++)box(17.85*i+i*j,.047,138,.48,.015,5,0xfaf9ee,base,0,false)
  if(i===1)for(let j=0;j<13;j++)box(0,.04,144-j*7,32.8,.012,.25,0x98887b,base,0,false)
  for(let j=0;j<6;j++)box(i*(3+j*5),.040,137,.17,.012,16,0xa49784,base,0,false)
 }
 const stone=surface('stone');stone.wrapT=stone.wrapS=T.RepeatWrapping;stone.repeat.set(4,.91)
 box(0,1.61,121,28,3.22,3,0xffffff,material(stone))
 box(0,3.25,121,28.4,.2,3.26,0xeee6d9)
 box(0,.29,122,28.45,.53,1.53,0x918575)
 block(0,121.5,28.5,4)
 box(0,1.43,98,27.6,2.85,43.6,0xaaa189)
 box(0,2.91,98,27.6,.17,43.6,0x638832)
 block(0,98,28,44)
 details()
 for(let z of [78,94,110,117])hedge(0,3.04,z,26.5,.123,1.64,z==110?2:0)
 for(let i of [-1,1]){
  bed(i*12,57,5.3,22);bed(i*34.5,87,7,48)
  bed(i*11,24,4.7,15)
 }
 bed(0,125.8,29,5.8,true)
 for(let x of [-15,15])for(let j=0;j<3;j++){
 const z=131+j*4.2;item(cylinder,base,x,.55,z,.23,1,.23,0x515968)
 item(cylinder,base,x,.83,z,.244,.14,.244,0xffdf87)}
 for(let i of [-1,1])for(let z=15;z<=111;z+=19)lamp(i*(z<40?30:30.7),z)
 for(let x=-360;x<=360;x+=30)for(let z of [-55,31,-199,143])if(Math.abs(x)>68&&!(z==-199&&x>70)&&!(z==31&&[-120,150].includes(x))&&!(z==-55&&x==150))lamp(x,z,false)
}
function lamp(x,z,banner=true){block(x,z,.3,.3)
 item(cylinder,base,x,3.72,z,.092,7.45,.092,0x344551)
 item(cylinder,base,x,.51,z,.18,1,.18,0x344551)
 box(x,7.35,z,1.6,.1,.1,0x24313c)
 for(let i of [-1,1]){item(cylinder,solid,x+i*.66,7.67,z,.238,.56,.238,0xfff9da);item(cylinder,base,x+i*.66,7.98,z,.29,.1,.29,0x2d4250)}
 if(banner){
 let s=Math.sign(x)
 box(x+s*.74,4.6,z,1.16,3.4,.072,0xcc202b)
 box(x+s*.74,3.1,z+.05,1.15,.11,.06,0xffca67)
 for(let y of [6.37,2.8])box(x+s*.73,y,z,1.49,.09,.12,0x283f48)
 panel(textMap('郑州科技学院',true),x+s*.74,4.72,z+.055,.66,2.78)
 }}

const {tree,bed,hedge}=garden({T,canvas,box,base,item,plane,block,trees,range,rand})
function landscaping(){
 for(let s of [-1,1]){
 tree(s*32,139,11,1,true);tree(s*32,114,12.5,1,true)
 tree(s*17.8,129,9.2,1,true)
 for(let i=0;i<8;i++)tree(s*(i<6?35:40),46+i*12,range(8,13),s==1?3:0,i>=4)
 for(let i=0;i<10;i++)tree(s*range(40,47),39+i*10,range(9,16),i%4==0?2:0)
 for(let i=0;i<4;i++)tree(s*(47+8*i),range(14,25),range(6,8),i==2?1:0)
 for(let i=0;i<8;i++)if(s<0||i<7)tree(s*(45+i*7),137,range(8,14),3,true)
 tree(s*42,128,14,3,true);tree(s*42,118,13,3,true)
 tree(s*39,97,15,3,true);tree(s*37,78,16,3,true)
 for(let i=0;i<14;i++)tree(s*72,-48+i*9,range(10,17),i%4==2?0:2)
 for(let i=0;i<22;i++)tree(s*range(48,68),range(51,130),range(7,14),i%5==0?3:0)
 }
 for(let i=-36;i<=36;i++){
 if(Math.abs(i*10)>83&&[213,257,372].every(v=>Math.abs(v-Math.abs(i*10))>8))
 for(let z of [30,-54,140,-199]){
 const x=i*10
 // Keep the new college wings, gym and workshop doorways free of poplars.
 if(z===140&&((x>=90&&x<170)||Math.abs(x+136)<9||[-353,-311,-278].some(cx=>Math.abs(x-cx)<12)))continue
 if(z==-54&&Math.abs(x-150)<10)continue; if(z==-199&&(x>216||Math.abs(x-101)<20))continue
 if(z==30&&(Math.abs(x+122)<21||Math.abs(x-151)<16||Math.abs(x-286)<15))continue
 tree(x,z,range(7,13),z==30&&i%4==0?1:rand()<.5?0:2)
 }
 tree(11*i,170,range(12,22),0);tree(11*i,-291,range(9,17),2)
 }
 for(let i=0;i<73;i++)for(let s of [-1,1])tree(s*range(390,405),i*6.4-293,range(10,19),i%5==0?2:0)
 let skyline=skins[0].clone();skyline.wrapS=skyline.wrapT=T.RepeatWrapping;skyline.repeat.set(1.6,3.75);skyline.needsUpdate=true
 const background=material(skyline)
 for(let i=0;i<130;i++){
 let x=range(-655,655),z=rand()<.5?range(-550,-388):range(236,532),h=range(15,45)
 box(x,h/2,z,range(23,58),h,25,0xc9e1f7,background,0,false)
 }
}
function facadeTexture(brick){
 return canvas(1024,512,(g,w,h)=>{
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
 let x=i*w/6,y=j*h/3
 g.fillStyle=brick?'#b96848':'#e8dcc8';g.fillRect(x,y,172,172)
 if(brick){g.fillStyle='#894533';for(let k=0;k<22;k++)g.fillRect(x,y+k*8,172,1)}
 g.fillStyle='#988578';g.fillRect(x+21,y+26,130,115)
 let grad=g.createLinearGradient(0,y,0,y+138)
 grad.addColorStop(0,'#32526c');grad.addColorStop(1,rand()<.4?'#97b7c2':'#7298af')
 g.fillStyle=grad;g.fillRect(x+26,y+31,120,106)
 g.fillStyle='#faefdf';for(let k=0;k<=3;k++)g.fillRect(x+25+k*39,y+30,4,108)
 g.fillRect(x+25,y+62,120,4);g.fillRect(x+15,y+138,140,7)
 g.fillStyle='#62584c66';g.fillRect(x+15,y+145,140,5)
 }noise(g,w,h,17)
 })
}
const skins=[facadeTexture(false),facadeTexture(true)]
function building(x,z,w,d,h,name,brick=0,front=1){
 plots.push([x,z,w,d,name]);block(x,z,w,d)
 let t=skins[brick].clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(Math.max(1,Math.round(w/4)/6),Math.round(h/3.55)/3);t.needsUpdate=true
 let m=material(t)
 box(x,h/2,z,w,h,d,0xffffff,m)
 for(let yy of [.55,h,h+.7])box(x,yy,z,w+.84,.68,d+.86,0xe9dfcc)
 for(let s of [-1,1])for(let r of [-1,1])box(x+s*(w/2-.65),h/2,z+r*d/2,1.95,h,.6,brick?0xb86544:0xede6d9)
 box(x,h+1.52,z-1,w*.25,2.12,d*.36,0xaaa6a3)
 for(let s of [-1,1]){
   box(x,h+1.13,z+s*(d*.5-.2),w,.62,.26,0xe4d8c8)
   box(x+s*(w*.5-.18),h+1.13,z,.26,.62,d,0xd9d2c6)
   for(let j=0;j<3;j++){
    const xx=x+s*(.21+.087*j)*w
    box(xx,h+1.42,z+d*.1,Math.min(3.8,w*.07),.84,3.62,0xc3bdb3)
    box(xx,h+1.87,z+d*.1,Math.min(3.21,w*.058),.14,3,0x4c6063)
   }
   for(let j=0;j<Math.min(4,Math.floor(h/4));j++){
    const xx=x+s*w*.246
    box(xx,2.37+j*3.55,z+front*(d*.5+.23),1.08,.72,.66,0xd1d3cf)
    box(xx,2.37+j*3.55,z+front*(d*.5+.58),.59,.53,.04,0x737977)
   }
 }
 if(!name)return
 let face=z+front*d/2
 box(x,h*.48,face,15,h*.93,1.5,0x3c6885)
 for(let j=-4;j<=4;j++)box(x+1.75*j,h*.48,face+front,.14,h*.94,.3,0xd2dedc)
 for(let j=0;j<h-1;j+=3.8)box(x,j,face+front,15,.17,.4,0xe2e5dd)
 for(let s of [-1,1])box(x+s*8,h/2,face,1.5,h+2,4,0xf4e6d3)
 box(x,5.3,face,22,.74,9,0xfff4ed);box(x,h-.4,face,22,3.6,4,brick?0x993f2e:0xdbc7aa)
 panel(textMap(name,false,brick?'#fff1d8':'#963512'),x,h-.4,face+front*2.06,name.length*2.2,2.15,front==1?0:PI)
 for(let i=0;i<6;i++)box(x,.09+i*.16,face+front*(2.6-i*.4),18,.26,.49,0xafa599)
 block(x,face,17,4.5)
}
function track(x,z,w,d,name){
 let t=canvas(1536,840,(g,W,H)=>{
 const path=(margin)=>{g.beginPath();g.roundRect(margin,margin,W-margin*2,H-margin*2,H/2-margin)}
 g.fillStyle='#b85745';g.fillRect(0,0,W,H)
 g.strokeStyle='#fff6e9';g.lineWidth=2
 for(let i=0;i<=8;i++){path(14+11*i);g.stroke()}
 path(106);g.fillStyle='#68a04a';g.fill()
 for(let i=0;i<14;i++){g.fillStyle=i%2?'#68ac57':'#599945';g.fillRect(312+65*i,133,65,574)}
 g.lineWidth=4;g.strokeRect(312,133,910,574);g.strokeRect(312,266,146,308);g.strokeRect(1076,266,146,308)
 g.strokeRect(312,335,52,170);g.strokeRect(1170,335,52,170)
 g.beginPath();g.arc(767,420,83,0,TAU);g.stroke();g.fillStyle='white';g.fillRect(765,133,4,574)
 noise(g,W,H,30)
 })
 const o=new T.Mesh(plane,material(t));o.position.set(x,.055,z);o.rotation.x=-PI/2;o.scale.set(w,d,1);o.receiveShadow=true;scene.add(o)
 plots.push([x,z,w,d,name,'track'])
 for(let s of [-1,1]){
 let tx=x+s*w*.298
 for(let i of [-1,1])box(tx,1.32,z+i*3.7,.15,2.64,.15,0xffffff)
 box(tx,2.64,z,.16,.16,7.55,0xffffff)
 for(let j=0;j<8;j++)box(tx+s*1.25,2.63,z-3.5+j,2.5,.035,.035,0xffffff)
 }
}
function courts(x,z,n,m){
 let t=canvas(512,900,(g,w,h)=>{
 g.fillStyle='#418a87';g.fillRect(0,0,w,h)
 g.fillStyle='#407db6';g.fillRect(47,55,418,790)
 g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(47,55,418,790)
 for(let y of [55,845]){
 g.fillStyle='#4477a7';g.fillRect(192,y==55?55:687,128,158);g.strokeRect(192,y==55?55:687,128,158)
 g.beginPath();g.arc(256,y,196,y==55?0:PI,y==55?PI:TAU);g.stroke()
 }
 g.beginPath();g.arc(256,450,58,0,TAU);g.stroke();g.fillStyle='white';g.fillRect(47,448,418,4)
 })
 t.wrapT=t.wrapS=T.RepeatWrapping;t.repeat.set(n,m)
 let o=new T.Mesh(plane,material(t));o.scale.set(n*18,m*32,1);o.rotation.x=-PI/2;o.position.set(x,.06,z);o.receiveShadow=true;scene.add(o)
 plots.push([x,z,n*18,m*32,'篮球场','court'])
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)for(let s of [-1,1]){
 let a=x+(i-(n-1)/2)*18,b=z+(j-(m-1)/2)*32+s*14
 block(a,b,.2,.2);box(a,1.8,b,.14,3.6,.14,0x1e6870)
 box(a,3.51,b,2.03,1.16,.15,0xf6f6ec)
 item(rim,base,a,3.11,b-s*.36,1,1,1,0xdc4426,0,PI/2)
 }}
const rim=new T.TorusGeometry(.32,.035,5,15)
function campus(){
 track(-13,-132,173,103,'南苑体育场');track(294,-230,140,76,'北苑体育场')
 courts(146,76,5,2)
 building(186,124,33,18,20,'药学院',0,-1)
 for(let i=0;i<22;i++){
 let a=i*7
 tree(219+a,-274,range(9,14),i%4==0?0:2)
 if(Math.abs(a-133)>8)tree(-123+a,-192,range(8,13),2)
 }
 for(let x of [-193,-171,-149])for(let j=0;j<7;j++)tree(x,52+j*6,8,1)
 for(let i=0;i<25;i++){tree(-138,range(-186,-182)+i*4,8,2)}
}

export async function createWorld(renderer,low=false){
 try{document.fonts.add(await new FontFace('calligraphy',font.slice(5).includes('base64')?'url('+font+')':'local(KaiTi)').load())}catch(e){console.warn(e)}
 const loader=new GLTFLoader()
 const models=await Promise.all([library,academics].map(b=>loader.parseAsync(b.buffer,'')))
 for(let {scene:model} of models){
  model.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=true;o.receiveShadow=true;o.material.side=T.FrontSide
    if(o.material.name==='Glass')o.material=glass()
    else if(['Copper','Brick','Warm','Ivory','Sandstone','Granite','Terracotta'].includes(o.material.name))stoneFinish(o)
  })
  scene.add(model)
 }
 let light=sky()
 facades();plaza();campus()
 const api={T,scene,box,item,base,cylinder,block,panel,canvas,material,textMap,floor,plots,tree,range,bush,hedge,building,road,glass}
 const animate=landmarks(api)
 sports(api);district(api);landscaping()
 const updateGate=eastGate(api)
 // Border belts and the small paths between residence blocks.
 for(let j=0;j<80;j++){
  tree(-383+j*9.6,range(-326,-304),range(14,26),j%3?0:3)
  tree(-378+j*9.5,range(182,195),range(11,19),j%4?0:2)
 }
 for(let j=0;j<18;j++){
  tree(-111,-176+5.3*j,range(8,14),2)
  tree(-212,-177+6*j,range(7,13),j%3?0:2)
  tree(79+7*j,-271,range(8,15),0)
  tree(363,-169+5.5*j,range(7,12),2)
 }
 for(let k=0;k<5;k++)for(let j=0;j<14;j++){
  const a=-377+j*8.3
  if(Math.abs(a+319)>4&&k!==2)tree(a,58-61*k,range(6,11),j%4?0:2)
 }
 for(let j=0;j<23;j++){
  const a=223+j*6
  if(a<344||a>361)tree(a,69,range(7,12),j%3?0:2)
  if(Math.abs(a-286)>23)tree(a,7,range(8,13),0)
 }
 for(let s of [-1,1]){
  for(let j=0;j<7;j++)tree(-13+s*(53+j*3.55),-72,range(7,13),2)
  for(let j=0;j<8;j++)tree(65*s,51+j*10.5,range(9,16),j%2?0:3)
 }
 flush()
 for(let o of scene.children)if(o.isMesh&&!o.isInstancedMesh&&o.geometry===plane&&o.material.transparent)o.userData.label=true
 const local=scene.children.filter(o=>o.isInstancedMesh||o.userData.label)
 const bounds=local.map(o=>o.isInstancedMesh?o.boundingSphere:new T.Sphere(o.position,o.scale.x))
 const nearby=new T.Vector3()
 
 const wings=new T.InstancedMesh(new T.ConeGeometry(.15,1.32,4).translate(0,.66,0),new T.MeshBasicMaterial({color:0x465c70}),18)
 wings.frustumCulled=false;scene.add(wings)
 const sunlight=bakeSunlight(scene,renderer,low)
 const climate=createClimate({scene,light,glass:glass(),base,maps,skins,wings,canvas,plots,sunlight})
 let lastX=-999,lastZ=-999
 return function update(x,z,time,renderer,mode,alt,dt,air,camera,night){
 animate?.(time,x,z,night)
 updateGate(x,z,dt,air)
 const limit=mode==='fast'?190:mode==='high'?570:335
 const fogRange=T.MathUtils.lerp(limit,Math.max(limit,490),T.MathUtils.smoothstep(alt,18,60))
 scene.fog.density=1.01/fogRange
 nearby.set(x,0,z)
 for(let i=0;i<local.length;i++)local[i].visible=(!local[i].geometry.userData.overhead||alt>13)&&bounds[i].center.distanceToSquared(nearby)<(bounds[i].radius+(local[i].userData.label?165:fogRange*1.18))**2
 if(Math.abs(lastX-x)>24||Math.abs(lastZ-z)>24){
 lastX=Math.round(x/24)*24;lastZ=Math.round(z/24)*24
 light.target.position.set(lastX,0,lastZ)
 light.position.copy(light.target.position).addScaledVector(sunPosition,114)
 renderer.shadowMap.needsUpdate=true
 }
 for(let i=0;i<9;i++){
   obj.position.set(((time*3.3+83+i*3.7)%330)-165,54+Math.sin(i*3)*3+Math.sin(i+time*.83)+i*.25,1+Math.cos(i)*12)
   obj.scale.set(1,1,.6)
   for(let j=0;j<2;j++){
    obj.rotation.set(0,0,(j?1:-1)*(1.2+.37*Math.sin(time*5+i)))
    obj.updateMatrix();wings.setMatrixAt(i*2+j,obj.matrix)
   }
 }
 wings.instanceMatrix.needsUpdate=true
 climate.update(x,z,time,alt,dt,mode,camera)
 }
}
let tileMaps={}
function stoneFinish(o){
 const brick=['Brick','Terracotta','Copper'].includes(o.material.name)
 const key=brick?'red':'pale'
 if(!tileMaps[key]){
 const tile=canvas(512,512,(g,w,h)=>{
   let seed=317
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   for(let j=0;j<16;j++)for(let i=0;i<8;i++){
     const shade=Math.ceil(228+27*rnd())
     g.fillStyle='rgb('+shade+','+shade+','+shade+')'
     g.fillRect(i*64,j*32,64,32)
     g.fillStyle=brick?'#fff9d483':'#63798a52';g.fillRect(i*64,j*32,64,1.5);g.fillRect(i*64,j*32,1.5,32)
     g.fillStyle='#ffffff9e';g.fillRect(i*64,j*32+2,64,1.3)
   }
   noise(g,512,512,17)
 })
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tileMaps[key]=tile
 }
 let p=o.geometry.attributes.position,n=o.geometry.attributes.normal,uv=[]
 // Each Blender object is a single material with independent normal islands.
 const scale=brick?2.4:o.material.name==='Warm'?2.91:8.53
 for(let i=0;i<p.count;i++){
    let u=Math.abs(n.getX(i))>.65?p.getZ(i):p.getX(i)
    let v=Math.abs(n.getY(i))>.65?p.getZ(i):p.getY(i)
    uv.push(u/scale,v/scale)
 }
 o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 o.material.map=tileMaps[key]
 if(o.material.name==='Copper')o.material.color.setHex(0xea8846)
}
let windowMat
function glass(){
 if(windowMat)return windowMat
 windowMat=new T.ShaderMaterial({
 vertexShader:`varying vec3 wp,wn; void main(){mat4 world=modelMatrix;
 #ifdef USE_INSTANCING
 world=world*instanceMatrix;
 #endif
 wp=(world*vec4(position,1.)).xyz;wn=normalize(mat3(world)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:glassShader
 })
 return windowMat
}

function details(){
 // Mottled granite, rough hewn with a slanted top face
 const geo=new T.IcosahedronGeometry(1,10)
 const attr=geo.attributes.position,rockColors=[]
 for(let i=0;i<attr.count;i++){
 const a=attr.getX(i),b=attr.getY(i),c=attr.getZ(i)
 const f=Math.sin(12*a+3*b)*Math.cos(13*c-3*b)
 let u=1+.08*f+.083*Math.sin(8*b-5*a+2*c)
 attr.setXYZ(i,u*a*4.7,(b+.08*Math.sin(6*a+2*c)+a*.12)*u*2.25,2.2*c*u)
 const color=new C(f>.35?0xcf9d75:0xaa7860).multiplyScalar(range(.71,1.31))
 rockColors.push(color.r,color.g,color.b)
 }
 geo.computeVertexNormals();geo.setAttribute('color',new T.Float32BufferAttribute(rockColors,3))
 const rock=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
 rock.position.set(0,4.02,86);rock.castShadow=true;rock.receiveShadow=true;scene.add(rock)
 let display=canvas(384,284,(g,w,h)=>{
 let grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#2386b5');grad.addColorStop(.72,'#95d0e6');grad.addColorStop(1,'#52855c');g.fillStyle=grad;g.fillRect(0,0,w,h)
 g.fillStyle='white';g.font='bold 46px KaiTi';g.textAlign='center';g.fillText('郑州科技学院',192,92)
 g.fillRect(80,122,224,3)
 for(let i=0;i<17;i++){g.fillStyle='#ddf1ff92';g.fillRect(i*24,range(179,238),22,72)}
 })
 panel(display,34.15,14,13.53,6.79,5.02)
 for(let s of [-1,1]){
 hedge(s*13.15,3.2,98,1.18,.52,42)
 if(s===1)for(let j=0;j<2;j++)hedge(0,3.07,80+j*13,24.98,.16,2,j%2==0?2:1)
 for(let z of [130,118,97,78])hedge(15.52*s,.46,z,1.34,.78,4.1)
 for(let z of [52,71,91,110]){
 let x=s*30.25
 for(let i=0;i<4;i++)box(x+i*.16*s,.6,z,.14,.083,2.65,0x93522d)
 for(let i=0;i<3;i++)box(x+.6*s,.8+i*.18,z,.09,.14,2.65,0x9e6234)
 for(let j of [-1,1]){box(x+.21*s,.29,z+j,.38,.6,.089,0x353e42);box(x+.61*s,.7,z+j,.09,.75,.09,0x353e42)}
 block(x+.26*s,z,.7,2.65)
 }
 for(let i=0;i<14;i++){
 let x=s*(33+i*2.88)
 box(x,.92,133,.18,1.84,.18,0x555761)
 for(let y of [.39,1.44])box(x+s*1.44,y,133,2.88,.104,.12,0x464d54)
 for(let j=1;j<9;j++)box(x+s*j*.32,.88,133,.044,1.48,.044,0x4a524c)
 }
 block(s*53,133,40,.2)
 }
 // Entry plaza bollards
 for(let j=-5;j<=5;j++){
 item(bush,base,j*1.62,.49,19,.44,.47,.44,0xd9d1b8)
 block(j*1.62,19,.64,.64)
 }
 // Flag, mast and planting at the staircase
 item(cylinder,base,-1.53,12,10,.091,18,.091,0xb9b6a7)
 const flag=canvas(480,320,(g,w,h)=>{
 g.fillStyle='#df2022';g.fillRect(0,0,w,h)
 for(let [x,y,r] of [[80,80,48],[160,32,16],[192,64,16],[192,112,16],[160,144,16]]){
 g.beginPath();for(let i=0;i<10;i++){
 const a=i*PI/5-PI/2+(r<20?Math.atan2(80-y,80-x)+PI/2:0),l=i%2?r*.382:r
 g.lineTo(x+l*Math.cos(a),y+l*Math.sin(a))}
 g.fillStyle='#ffde1e';g.fill()
 }
 })
 const flagGeo=new T.PlaneGeometry(4.2,2.8,30,5),p=flagGeo.attributes.position
 for(let i=0;i<p.count;i++){p.setZ(i,.16*Math.sin(p.getX(i)*3));p.setY(i,p.getY(i)-.08*p.getX(i))}
 const f=new T.Mesh(flagGeo,new T.MeshLambertMaterial())
 f.geometry=flagGeo;f.material.map=flag;f.material.side=T.DoubleSide;f.position.set(.6,19.4,10);scene.add(f)
 for(let k=0;k<8;k++)hedge(0,2.32+k*.33,10.6-k*.9,17.8,.34,.97,(k==0||k==7)?1:2)
}



