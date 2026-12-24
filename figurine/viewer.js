import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import mesh from './Winter-Thanos.glb'
const $=s=>document.querySelector(s), PI=Math.PI, clamp=T.MathUtils.clamp
const view=$('#stage')
$('#download').href=URL.createObjectURL(new Blob([mesh],{type:'model/gltf-binary'}))
const scene=new T.Scene(),camera=new T.OrthographicCamera(-.25,.25,.25,-.25,.005,4)
const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:true,powerPreference:'low-power'})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.07
const figure=new T.Group()
scene.add(figure)
const model=await new GLTFLoader().parseAsync(mesh.buffer,'')
figure.add(model.scene)
model.scene.traverse(o=>{
 if(!o.isMesh)return
 const m=o.material
 if(m.transparent){m.depthWrite=false;m.side=T.FrontSide;m.opacity=.075}
 else m.side=T.DoubleSide
 if(m.name==='Catchlight')m.emissive.setHex(0xeeeeff)
 if(m.name==='Black acetate')m.roughness=.29
})
$('#status').textContent=''
const hemi=new T.HemisphereLight(0xfff8ff,0xd4c8e3,1.21)
scene.add(hemi)
function sun(color,power,x,y,z){
 const l=new T.DirectionalLight(color,power)
 l.position.set(x,y,z)
 scene.add(l)
 return l
}
const key=sun(0xffdfb9,2.17,3,5,4)
const fill=sun(0xc6dcff,1.33,-4,2,3)
const rim=sun(0xffb35b,3.45,2.6,3,-3)
const blue=sun(0x93c6ff,2.36,-4,1,-3)
const shadow=new T.Group()
figure.add(shadow)
function texture(size,fn){
 const e=document.createElement('canvas');e.width=e.height=size
 fn(e.getContext('2d'),size)
 return new T.CanvasTexture(e)
}
const spot=texture(128,(g,s)=>{
 const grad=g.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#ffffff');grad.addColorStop(.4,'#ffffffa3');grad.addColorStop(1,'#ffffff00')
 g.fillStyle=grad;g.fillRect(0,0,s,s)
})
function shade(x,z,w,d,opacity){
 const p=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:spot,color:0x1b2945,toneMapped:false,transparent:true,depthWrite:false,opacity}))
 p.position.set(x,-.001,z);p.rotation.x=-PI/2;shadow.add(p)
}
shade(0,0,.264,.208,.39)
for(const s of [-1,1])shade(.032*s,.013,.09,.126,.75)
let seed=1290
const rng=()=> (seed=seed*16807%2147483647)/2147483647
// A defocused winter street, drawn once per size. The separate flakes are
// in 3D space so they can pass behind the model.
function street(){
 seed=250
 const bg=$('#street'),h=bg.height=900,w=bg.width=Math.min(2500,Math.round(h*innerWidth/innerHeight))
 const g=bg.getContext('2d')
 const gradient=(...colors)=>{
  let grad=g.createLinearGradient(0,0,0,h)
  colors.forEach(([a,c])=>grad.addColorStop(a,c))
  g.fillStyle=grad;g.fillRect(0,0,w,h)
 }
 function glow(x,y,r,c,amount=1){
   const grd=g.createRadialGradient(x,y,0,x,y,r)
   grd.addColorStop(0,c);grd.addColorStop(1,c+'00')
   g.globalAlpha=amount;g.fillStyle=grd;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1
 }
 function circle(x,y,r,c){
   g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()
 }
 function line(a,b,c,d,color,width){
   g.lineWidth=width;g.strokeStyle=color;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()
 }
 gradient([0,'#101d33'],[.42,'#375271'],[.69,'#7190ae'],[.78,'#ccc8c8'],[1,'#8794ab'])
 for(let x=-60;x<w;){
   let b=50+110*rng(),y=130+rng()*337
   g.fillStyle=['#1c3048','#1d314a','#283f5c'][Math.floor(rng()*3)]
   g.fillRect(x,y,b,680-y)
   for(let i=x+13;i<x+b-14;i+=30)for(let j=y+25;j<644;j+=40){
     let a=rng()
     g.fillStyle=a<.065?'#ffcf87':a<.18?'#a1c1db55':'#121f3533'
     g.fillRect(i,j,12,19)
   }
   x+=b+3
 }
 glow(.5*w,534,540,'#97b7db',.64)
 function branch(x,y,len,a,r,level){
   let ex=x+len*Math.sin(a),ey=y-len*Math.cos(a)
   line(x,y,ex,ey,'#142537',r)
   if(r>4)line(x,y-r*.39,ex,ey-r*.39,'#a6b3c8',r*.19)
   if(level<=0)return
   for(let j=0;j<3;j++)branch(ex,ey,len*(.51+rng()*.31),a+(j-1)*(.25+rng()*.5),r*.5,level-1)
 }
 for(const s of [-1,1])for(let k=0;k<4;k++){
   const x=w*(.5+s*(.54-.075*k)),y=738-32*k
   branch(x,y,242-k*46,s*.06,32-k*5,5)
 }
 for(let i=0;i<65;i++){
   let x=rng()*w,y=583+rng()*90
   glow(x,y,18+24*rng(),rng()<.66?'#ffc680':'#99d6ff',.59)
   circle(x,y,3+rng()*9,rng()<.72?'#ffddab':'#c8e8ff')
 }
 function lantern(x,y,k){
   line(x,y,x,707,'#142136',15*k)
   line(x,y,x,661,'#1e2939',9*k)
   line(x-30*k,y-37*k,x+30*k,y-37*k,'#263147',10*k)
   g.fillStyle='#ffd684';g.fillRect(x-20*k,y-32*k,40*k,57*k)
   glow(x,y,219*k,'#ffa945',.45);glow(x,y,106*k,'#ffb652',.75);glow(x,y,61*k,'#ffdd9c')
   circle(x,y,17*k,'#fff9d4')
 }
 lantern(w*.838,232,1.28);lantern(w*.214,400,.69)
 for(const s of [-1,1]){
   for(let i=0;i<36;i++){
     const x=w*(.5+s*(.19+rng()*.35)),y=720-rng()*39,r=rng()*58+19
     circle(x,y,r,'#33485e');circle(x,y-r*.51,r*.83,'#a4b6ca')
   }
 }
 const grad=g.createLinearGradient(0,670,0,920)
 grad.addColorStop(0,'#c5d3df');grad.addColorStop(.28,'#cbd4df');grad.addColorStop(1,'#73869e')
 g.fillStyle=grad;g.fillRect(0,701,w,300)
 glow(.8*w,715,288,'#ffdfb2',.45)
 for(let i=0;i<520;i++){
   const x=rng()*w,y=704+205*rng()
   line(x,y,x+rng()*75,y,'#536c8920',rng()*4)
 }
 glow(.5*w,710,208,'#e7edf0',.39)
 const vignette=g.createRadialGradient(w*.5,h*.48,h*.19,w*.5,h*.48,Math.max(h*.78,w*.61))
 vignette.addColorStop(0,'#08173500');vignette.addColorStop(1,'#0310267f')
 g.fillStyle=vignette;g.fillRect(0,0,w,h)
}
const count=414,flakeGeo=new T.BufferGeometry()
const flakes=new Float32Array(count*3),speed=[]
for(let i=0;i<count;i++){
 flakes.set([(rng()-.5)*1.29,rng()*.52-.061,rng()*.24-.449],3*i)
 speed.push(rng()*.035+.02)
}
flakeGeo.setAttribute('position',new T.BufferAttribute(flakes,3))
const snow=new T.Points(flakeGeo,new T.PointsMaterial({map:spot,transparent:true,opacity:.96,size:.003,depthWrite:false,toneMapped:false}))
scene.add(snow)
const home=.184
let yaw=home,pitch=.147,zoom=1,auto=false,studio=false,changed=true
function resize(){
 const w=innerWidth,h=innerHeight,r=w/h
 const frustum=Math.max(h<510&&r>1.42?.431:r<.8?.51:.47,.257/r)
 camera.left=-r*frustum/2;camera.right=r*frustum/2
 camera.top=frustum/2;camera.bottom=-frustum/2
 camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2050000/(w*h))))
 renderer.setSize(w,h,false)
 snow.material.size=Math.max(2.5,Math.min(6,h/174))
 street();changed=true
}
window.addEventListener('resize',resize);resize()
function draw(){
 const posY=.18+offset-(innerHeight<510&&innerWidth/innerHeight>1.42?0:.013)/zoom
 camera.position.set(0,posY+Math.sin(pitch),Math.cos(pitch))
 camera.lookAt(0,posY,0)
 camera.zoom=zoom;camera.updateProjectionMatrix()
 figure.rotation.y=yaw
 renderer.render(scene,camera)
}
function rotate(b){
 auto=b;$('#spin').setAttribute('aria-pressed',String(b))
 $('#spin span').textContent=b?'暂停旋转':'自动旋转'
 $('#spin').setAttribute('aria-label',b?'暂停旋转':'自动旋转')
 changed=true
}
function reset(){
 rotate(false);zoom=1;pitch=.147;yaw=home;offset=0
}
let offset=0
function scale(f,cy=innerHeight*.42){
 const old=zoom
 zoom=clamp(zoom*f,.78,3)
 offset=clamp(offset+(1/old-1/zoom)*camera.top*(1-2*cy/innerHeight),-.13,.13)
 if(zoom<=1)offset=0
 changed=true
}
$('#spin').onclick=()=>rotate(!auto)
$('#reset').onclick=reset
$('#light').onclick=()=>{
 studio=!studio
 $('main').classList.toggle('studio',studio)
 $('#light span').textContent=studio?'雪夜':'摄影棚'
 hemi.intensity=studio?1.54:1.21
 key.color.setHex(studio?0xfff4e8:0xffdfb9)
 rim.intensity=studio?1.83:3.45;blue.intensity=studio?1.07:2.36
 snow.visible=!studio;changed=true
}
view.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0012),e.clientY)}
view.oncontextmenu=e=>e.preventDefault()
const down=new Map()
view.onpointerdown=e=>{
 view.setPointerCapture(e.pointerId)
 rotate(false)
 down.set(e.pointerId,[e.clientX,e.clientY])
}
view.onpointermove=e=>{
 if(!down.has(e.pointerId))return
 let [a,b]=down.get(e.pointerId),dx=e.clientX-a,dy=e.clientY-b
 if(down.size===2){
   const [x,y]=[...down.entries()].find(([id])=>id!==e.pointerId)[1]
   scale(Math.hypot(x-e.clientX,y-e.clientY)/Math.max(1,Math.hypot(x-a,y-b)),(e.clientY+y)/2)
 }else if((e.buttons===2||e.shiftKey)&&zoom>1){
   offset=clamp(offset+dy*camera.top*2/innerHeight/zoom,-.135,.135)
 }else{
   yaw+=dx*.009
   pitch=clamp(pitch+dy*.005,-.5,1.12)
 }
 down.set(e.pointerId,[e.clientX,e.clientY]);changed=true
}
view.onpointerup=view.onlostpointercapture=view.onpointercancel=e=>down.delete(e.pointerId)
view.onkeydown=e=>{
 switch(e.key){
   case 'ArrowRight':yaw+=.14;break
   case 'ArrowLeft':yaw-=.14;break
   case 'ArrowUp':pitch=clamp(pitch+.09,-.5,1.12);break
   case 'ArrowDown':pitch=clamp(pitch-.09,-.5,1.12);break
   case 'Home':reset();break
   case '+':case '=':scale(1.14);break
   case '-':scale(.877);break
   default:return
 }
 e.preventDefault();rotate(false)
}
const still=matchMedia('(prefers-reduced-motion: reduce)').matches
let last=0
function loop(now){
 requestAnimationFrame(loop)
 if(document.hidden||(!changed&&!auto&&(studio||still||now-last<40)))return
 const dt=Math.min(.08,(now-last)*.001)
 last=now
 if(auto)yaw+=.52*dt
 if(!studio&&!still){
   for(let i=0;i<count;i++){
     flakes[i*3]+=dt*(.004+.006*Math.sin(now*.00082+i))
     if((flakes[3*i+1]-=dt*speed[i])<-.146)flakes[i*3+1]+=.602
   }
   flakeGeo.attributes.position.needsUpdate=true
 }
 draw();changed=false
}
requestAnimationFrame(loop)
