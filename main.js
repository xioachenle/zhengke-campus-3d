import * as T from 'three'
import {scene,createWorld,blocks,trees,plots,roads} from './world.js'
const $=id=>document.getElementById(id),PI=Math.PI,clamp=T.MathUtils.clamp
import {createPlayer} from './player.js'
import {createPedestrians} from './pedestrians.js'
import {setClimate} from './climate.js'
import {createAlbum,download} from './album.js'
import {createBeacons,checkInRadius,meters} from './beacons.js'
const paths={
album:'<path d="M5 7 4 4l13-2 1 4M3 7h18v14H3z"/><path d="m3 18 5-5 4 4 3-3 6 6"/><circle cx="16.7" cy="10.7" r="1.1"/>',
gear:'<path d="m10 2 4 0 .7 2.4 2.1.9 2.2-1.2 2.7 3-1.4 2.1.7 2 2 1v3l-2.4.8-1.5 2.2.4 2-3 1.9-1.9-1.8-3.1.3-1.1 1.8-3.6-1 .1-2.4-2.2-1.8-2.4.3-1-3.7 2-1.4.2-2.5-1.3-1.5 1.9-3.2 2.5.6 2.4-1Z"/><circle cx="12" cy="12.2" r="3.5"/>',
play:'<path d="m6 4 13 8-13 8z" fill="currentColor"/>',
pose:'<path d="M4 12a8 8 0 0 1 14-5l2 2m0-6v6h-6M20 12a8 8 0 0 1-14 5l-2-2m0 6v-6h6"/>',
save:'<path d="M12 3v12M7 10l5 5 5-5M3 16v4h18v-4"/>',
spring:'<g stroke="#fff3ec" fill="#ff9fc2" stroke-width="1">'+[0,72,144,216,288].map(a=>'<path transform="rotate('+a+' 12 12)" d="M12 12Q5 5 10 1l2 2 2-2q5 4-2 11Z"/>').join('')+'<circle cx="12" cy="12" r="3" fill="#ffe68e"/></g>',
summer:'<path d="M21 3C17 6 1 4 5 18q16 5 16-15Z" fill="#93d876" stroke="#c8ee9d"/><path d="M3 21 16 9" stroke="#397458"/>',
autumn:'<path d="m12 1 3 6 3-2-1 6 5-1-4 7h-5l-1 5-1-5H6L2 10l5 1-1-6 3 2Z" fill="#ff9145" stroke="#ffc475"/>',
winter:'<path stroke="#8ddcff" d="M12 1v22M2.5 6.5l19 11m0-11-19 11M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M6 19l1-4-4-1M18 5l-1 4 4 1"/>',
sun:'<g stroke="#ffdf68"><circle cx="12" cy="12" r="5" fill="#ffdf68"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></g>',
moon:'<path d="M20.5 15A9 9 0 0 1 9 3a9 9 0 1 0 11.5 12Z" stroke="#fff3cb" fill="#ffe994"/><path d="M17 3v5m-2.5-2.5h5"/>',
pin:'<path d="M19.5 10c0 5-7.5 12-7.5 12S4.5 15 4.5 10a7.5 7.5 0 0 1 15 0Z"/><circle cx="12" cy="10" r="2.5"/>',
map:'<path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zm7-3v17m6-14v17"/>',
camera:'<path d="M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5"/>',
audio:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q5 6 0 12"/>',
help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 3c-.9.4-1 .8-1 1.8m0 3h.01"/>',
full:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
shrink:'<path d="M8 3v5H3m13-5v5h5M8 21v-5H3m13 5v-5h5"/>',
flag:'<path d="M5 22V4m0 0q4-3 8 0t8 0v10q-4 3-8 0t-8 0Z"/>',
mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
x:'<path d="M6 6l12 12M6 18 18 6"/>',jump:'<path d="M12 20V5m-7 7 7-7 7 7"/>',
fly:'<path d="m2 10 9-7 11 7-10 6zm0 5 10 6 10-6"/>',
walk:'<circle cx="13" cy="4" r="2"/><path d="m5 13 3-4 4-1 4 5 4 1m-8-6-2 7 5 2 1 5m-6-7-3 6"/>',
check:'<path d="m5 12 5 5 9-10"/>',go:'<path d="m9 6 6 6-6 6"/>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[k]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const spots=[
 ['东一门',0,154,0,-.115],['图书馆广场',0,70,0,.141],
 ['音乐厅',-120,41,-.05,.095],['南苑体育场',-13,-138,PI+.08,.08],
 ['综合教学楼',101,-183,0,.212],['实验中心',151,42,0,.219],
 ['篮球场',148,104,0,.03],['众创中心',286,22,0,.215],
 ['北苑体育场',269,-211,1.18,.02],['校训花坛',91,86,-.17,.01],
 ['科教中心',150,-44,0,.245],['电教中心',148,-112,.01,.163],
 ['轮滑场',315,-149,-PI/2,.044],['网球场',299,-98,-PI/2,.04],
 ['喷泉广场',-105,43,-2.76,.025],['郑科公园',10,-229,-.105,.12],
 ['我爱郑科',-119.5,94,.12,-.047],['艺术中心',-202,39,-.43,.145],
 ['体艺中心',-141,154,0,.173],['南苑餐厅',-80,-204,0,.108],
 ['大学生活动中心',132,112.3,PI+.04,.13],['工程训练与创新中心',-311,154,0,.062],
 ['机械工程学院',173,-207,-.05,.21],['成乾餐厅',257,154,0,.16]
]
const mapPins=[[0,147],[0,19],[-133,-7],[-18,-131],[92,-232],[148,-7],[159,80],[278,-15],[295,-236],[76,89],[141,-87],[151,-151],[299,-166],[291,-99],[-106,52],[8,-232],[-114,103],[-211,-10],[-174,129],[-80,-232],[150,138],[-312,130],[172,-234],[263,128]]
// The cinematic follows a continuous spline. Start and end are independent of the walk camera.
const route=[[0,8,154, 0,10,8],[2,10,88, 0,9,3],[-20,34,39, -6,11,-6],[-89,46,23, -45,9,-4],[-165,47,47, -111,6,7],[-196,66,-45, -124,7,-32],[-142,76,-134, -55,4,-123],[-49,59,-180, 24,5,-151],[48,57,-166, 93,9,-220],[124,48,-170, 162,11,-159],[202,54,-156, 264,2,-160],[285,73,-131, 309,6,-71],[336,67,-62, 285,10,-33],[319,61,18, 269,9,-15],[204,57,61, 142,8,-21],[105,71,107, 35,10,-2],[24,107,152, 0,5,-38],[-15,136,158, 0,2,-39]]
const path=new T.CatmullRomCurve3(route.map(a=>new T.Vector3(...a)))
const focusPath=new T.CatmullRomCurve3(route.map(a=>new T.Vector3(...a.slice(3))))
let tourTime=-1,savedPose,quality='auto',software=false,statsOn=false,frameStart=0,frames=0
function touring(){
 if(tourTime>=0){
  ;[x,z,yaw,pitch,air,height,eye]=savedPose
  tourTime=-1;$('hud').classList.remove('cinema')
 }else{
  clear();savedPose=[x,z,yaw,pitch,air,height,eye];tourTime=0;air=true
  $('hud').classList.remove('hiddenHud');$('hud').classList.add('cinema');view.focus()
 }
}
function fly(dt){
 tourTime+=dt
 let f=Math.min(tourTime/44,1)
 const pos=path.getPoint(f),v=focusPath.getPoint(f).sub(pos)
 x=pos.x;z=pos.z;height=pos.y
 yaw=Math.atan2(v.x,-v.z);pitch=Math.atan2(v.y,Math.hypot(v.x,v.z))
 $('journey').style.width=(f*100)+'%'
 if(f===1)touring()
}
const camera=new T.PerspectiveCamera(50,1,.115,1400)
let x=0,z=154,yaw=0,pitch=-.076,eye=1.86,vy=0,jy=0,air=false,height=88,time=0
// Start with the environment running even when Windows "Animation effects"
// is off: WebView2 then reports prefers-reduced-motion, which used to freeze
// every pedestrian until the player found the resume button. The explicit
// environment pause button below still lets anyone stop the motion.
let renderer,update,paused=false
let visited=new Set()
let player,album,beacons,pedestrians,season=0,night=false,zoom=5,zone=-1,heading=.06
const seasons=['春季','夏季','秋季','冬季'],glyphs=['spring','summer','autumn','winter']
const modal=()=>document.querySelector('dialog[open]')
const keys=new Set()
if(window.claude?.use)document.documentElement.classList.add('hosted')
const view=$('view'),radar=$('radar').getContext('2d'),compass=$('compass').getContext('2d')
let joyX=0,joyY=0,toastTimer
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2500)}
function resize(){
 const w=view.clientWidth,h=view.clientHeight
 let budget=quality==='high'?2500000:quality==='fast'?670000:1450000
 if(software&&quality!=='high')budget=300000
 renderer.setPixelRatio(adaptive*Math.min(devicePixelRatio,1.5,Math.sqrt(budget/(w*h))))
 renderer.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix()
}

function location(){
 let distances=spots.map(([,a,b])=>Math.hypot(x-a,z-b)),i=distances.indexOf(Math.min(...distances))
 const label=spots[i][0],distance=meters(distances[i])
 if($('location').textContent!=label)$('location').textContent=label
 if($('nearDistance').textContent!==distance)$('nearDistance').textContent=distance
 $('where').classList.toggle('done',visited.has(i))
 const active=!air&&distances[i]<=checkInRadius?i:-1
 if(zone!==active){
  zone=active
  $('snap').classList.toggle('away',zone===-1)
  $('snap').querySelector('span').textContent=zone>=0?'拍照打卡':'自由拍照'
 }
}
function count(){
 const el=$('count')
 el.innerHTML=visited.size+'<em>/ '+spots.length+'</em>'
 if(visited.size&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  el.animate([{opacity:.15,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:260})
}
function changeSeason(s,n){
 season=s;night=n
 setClimate(s,n)
 $('season').innerHTML=icon(glyphs[s])+seasons[s]+'<svg class="down" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5"/></svg>'
 $('day').innerHTML=icon(n?'moon':'sun')+(n?'夜晚':'白天')
 $('day').setAttribute('aria-label',n?'切换为白天':'切换为夜晚')
 document.querySelectorAll('#seasons button').forEach((el,i)=>el.setAttribute('aria-pressed',i===s))
 picker(false)
 try{localStorage.setItem('zit.mjg.season',s);localStorage.setItem('zit.mjg.night',n)}catch{}
}
function picker(open){
 if(open)releaseLook()
 $('season').setAttribute('aria-expanded',open)
 $('seasons').hidden=!open
}
for(let i=0;i<4;i++){
 const el=document.createElement('button')
 el.innerHTML=icon(glyphs[i])+seasons[i]
 el.onclick=()=>changeSeason(i,night)
 $('seasons').append(el)
}
$('season').onclick=()=>picker($('seasons').hidden)
$('day').onclick=()=>changeSeason(season,!night)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#env'))picker(false)})
function compassDraw(){
 const g=compass,w=628
 g.clearRect(0,0,w,128);g.textAlign='center'
 let heading=270+yaw*180/PI
 for(let a=Math.floor(heading/5)*5-45;a<heading+47;a+=5){
 let c=314+(a-heading)*6.9,deg=(a%360+360)%360
 g.globalAlpha=clamp((314-Math.abs(c-314))/111,0,1)
 g.fillStyle='white'
 if(deg%45==0){g.font='bold '+(deg%90?22:31)+'px Arial';g.fillText(['N','NE','E','SE','S','SW','W','NW'][deg/45],c,43)}
 else g.fillRect(c,deg%15?27:19,deg%15?2:3,deg%15?11:21)
 }
 g.globalAlpha=1;g.beginPath();g.moveTo(305,69);g.lineTo(323,69);g.lineTo(314,55);g.fillStyle='#ffda59';g.fill()
}
const mapImage=document.createElement('canvas')
function initMap(){
 mapImage.width=2740;mapImage.height=2000
 const g=mapImage.getContext('2d')
 g.scale(2.5,2.5);g.translate(548,469)
 function rect(x,z,w,d,c){g.fillStyle=c;g.fillRect(x-w/2,z-d/2,w,d)}
 rect(0,-40,1300,900,'#b2d497')
 rect(0,-60,785,445,'#d6e5b8')
 rect(0,67,143,152,'#e8e5d1')
 for(let [a,b,w,d] of roads){rect(a,b,w+5,d+5,'#c8c7ae');rect(a,b,w,d,'#fff8ea')}
 rect(0,93,29,70,'#98c96e');rect(0,122,30,5,'#bba790')
 for(let [a,b,w,d,name,kind] of plots){
 if(kind==='pond'){rect(a,b,w,d,'#69afc1');continue}
 if(kind=='track'){g.fillStyle='#d68762';g.beginPath();g.roundRect(a-w/2,b-d/2,w,d,d*.45);g.fill();rect(a,b,w*.63,d*.7,'#7aba78');continue}
 if(kind=='court'){rect(a,b,w,d,'#78bbba');continue}
 rect(a+2,b+2,w,d,'#bba98c');rect(a,b,w,d,'#ede2cc');rect(a,b,w-4,d-4,'#d6c2a5')
 }
 for(let [a,b,t] of trees){g.fillStyle=t==1?'#e8b4bc':'#87b971';g.beginPath();g.arc(a,b,3,0,PI*2);g.fill()}
}
function arrow(g,a,b,angle,size=1){
 g.save();g.translate(a,b);g.rotate(angle);g.scale(size,size)
 g.fillStyle='#086faf40';g.beginPath();g.moveTo(0,0);g.arc(0,0,74,-2.12,-1.02);g.fill()
 g.beginPath();g.moveTo(0,-23);g.lineTo(17,18);g.lineTo(0,10);g.lineTo(-17,18);g.closePath();g.strokeStyle='white';g.lineWidth=7;g.lineJoin='round';g.stroke();g.fillStyle='#0b6685';g.fill();g.restore()
}
function miniMap(){
 let g=radar;g.save();g.translate(180,180)
 g.drawImage(mapImage,-(548+x)*1.55,-(469+z)*1.55,1096*1.55,800*1.55)
 g.fillStyle='#17334c';g.font='bold 24px Arial';g.textAlign='center';g.fillText('N',151,8)
 for(let [i,[,a,b]] of spots.entries())if(Math.hypot(a-x,b-z)>10&&Math.hypot(a-x,b-z)<103){
 g.fillStyle=visited.has(i)?'#186d58':'#e6742c';g.beginPath();g.arc((a-x)*1.55,(b-z)*1.55,8,0,PI*2);g.fill();g.strokeStyle='white';g.lineWidth=3;g.stroke()}
 arrow(g,0,0,yaw,1.2);g.restore()
}
const lines=['扎啤吧，郑科这么好看的','其实郑科我天天来，我还有郑科的会员呢']
const speech=$('speech'),headPoint=new T.Vector3()
let nextLine=0,speechDelay=0,introLine=true
function sayLine(){
 speech.firstElementChild.textContent=lines[nextLine]
 nextLine=(nextLine+1)%lines.length
 speech.hidden=false
 speechDelay=6
}
function updateSpeech(dt,hidden){
 if(hidden){
  speech.hidden=true
  speechDelay=0
  return
 }
 // The game clock stops behind dialogs. CSS must not run a separate
 // countdown that can finish while the player is looking at the map.
 speechDelay-=dt
 if(speechDelay<=0){
  if(speech.hidden)sayLine()
  else{
   speech.hidden=true
   speechDelay=introLine?2:12+Math.random()*8
   introLine=false
  }
 }
 if(speech.hidden)return
 headPoint.copy(player.root.position)
 headPoint.y+=1.96
 headPoint.project(camera)
 speech.style.top=Math.max(90,(1-headPoint.y)*innerHeight/2-16)+'px'
}
function tick(ms){
 let dt=Math.min(.09,(ms-last)/1000)||.016;last=ms
 if(!modal()&&!document.hidden){
 if(!paused)time+=dt
 if(!frameStart||ms-frameStart>2600){frameStart=ms;frames=0}
 frames++
 if(ms-frameStart>=900){
  let fps=frames*1000/(ms-frameStart)
  $('fps').textContent=Math.round(fps)+' FPS'
  $('renderinfo').textContent=Math.round(fps)+' 帧/秒  ·  '+view.width+' × '+view.height
  frameStart=ms;frames=0
  if(quality==='auto'){
   slow=fps<40?Math.max(slow+1,1):fps>55?Math.min(slow-1,-1):0
   if(slow>=2&&adaptive>.68){adaptive=Math.max(.66,adaptive-.15);resize();slow=0}
   if(slow<=-7&&adaptive<1){adaptive=Math.min(1,adaptive+.08);resize();slow=0}
  }
 }
 const oldX=x,oldZ=z
 if(tourTime>=0)fly(dt)
 else{
 yaw+=(keys.has('KeyE')-keys.has('KeyQ'))*dt*1.68
 let a=(keys.has('KeyD')||keys.has('ArrowRight'))-(keys.has('KeyA')||keys.has('ArrowLeft'))+joyX
 let b=(keys.has('KeyW')||keys.has('ArrowUp'))-(keys.has('KeyS')||keys.has('ArrowDown'))-joyY
 let speed=(air?42:keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(joyX,joyY)>.92?13:5.4)*dt/Math.max(1,Math.hypot(a,b))
 let dx=(a*Math.cos(yaw)+b*Math.sin(yaw))*speed,dz=(a*Math.sin(yaw)-b*Math.cos(yaw))*speed
 if(a||b){
 if(!air&&z>128&&z<130&&Math.abs(x)<14.9&&b>0&&!hint){hint=true;toast("用 A 或 D 绕过花坛，沿两侧道路进校")}
 let steps=Math.ceil(speed/.4)
 for(let i=0;i<steps;i++){
 if(air||free(x+dx/steps,z))x=clamp(x+dx/steps,-378,368)
 if(air||free(x,z+dz/steps))z=clamp(z+dz/steps,-280,161)
 }
 }
 if(!air){
 vy-=dt*17;jy=Math.max(0,jy+vy*dt);if(!jy)vy=0
 const rise=Math.abs(z+206),dxBridge=Math.abs(x-10)
 const crossing=dxBridge<2.8&&rise<21.12&&(rise>11||eye>5.5)
 const steps=crossing?clamp((21.12-rise)*.54,0,5.62):(z<-204.8&&z>-260&&Math.abs(x-101)<17.4)?clamp((-z-204.8)*.49,0,.68):0
 eye=1.86+steps
 }

 }
 const speed=Math.hypot(x-oldX,z-oldZ)/dt
 if(!air&&speed>.001){
  const target=Math.atan2(x-oldX,z-oldZ)
  heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*(1-Math.exp(-19*dt))
 }
 player.root.visible=!air
 if(air){
  camera.position.set(x,height,z);camera.rotation.set(pitch,-yaw,0,'YXZ')
  lens(camera,clamp(2*Math.atan(.65/camera.aspect)*180/PI,55,85))
 }else{
  player.root.position.set(x,ground(x,z)+jy,z)
  player.root.rotation.y=heading
  player.update(paused&&speed===0&&!jy?0:dt,speed,jy)
  chaseCamera()
 }
 const hideMarkers=tourTime>=0||$('hud').classList.contains('hiddenHud')
 beacons.update(x,z,time,camera,hideMarkers,air)
 updateSpeech(dt,hideMarkers||air)
 pedestrians.update(x,z,time,night,air,camera)
 illuminate(camera,dt)
 renderer.render(scene,camera)
 if(tourTime<0&&(ms-mapTime>60||!mapTime)){location();miniMap();compassDraw();mapTime=ms}
 }
 if(modal()||document.hidden){frameStart=frames=0}
 requestAnimationFrame(tick)
}
function free(a,b){
 const s=Math.abs(b+206),d=Math.abs(a-10)
 if(d<3.26&&s<21){
  if(d>2.52&&(s>10.8||eye>5.2))return false
  if(d<2.55&&s>10.8&&s<12.4&&eye<4)return false
 }
 return !blocks.some(([xx,zz,w,d])=>Math.abs(xx-a)<w+.38&&Math.abs(zz-b)<d+.38)}
let last=0,slow=0,adaptive=1,hint=false,mapTime=0

function ground(a,b,level=eye-1.86){
 // Bridge and courtyard have their own walkable decks.
 if(level>0)return level+.017
 if(a>216&&b<-71&&b>-178)return .09
 if(Math.abs(a-150)<7&&Math.abs(b+60)<26)return .077
 if(Math.abs(a+115)<11&&b>86.7&&b<90)return .1
 return (Math.abs(a)<32&&b>115&&b<146?.081:.067)
}
function lens(cam,fov){
 if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
}
// Orbit about a point on the jacket. A blocked boom rises, avoiding the
// wall instead of pushing the lens through the actor.
function chaseCamera(){
 const portrait=clamp(1.2-camera.aspect,0,.8)
 const rise=.208-pitch
 let dist=zoom*(1-.16*portrait),run=dist*Math.cos(rise),lift=dist*Math.sin(rise)
 const sx=-Math.sin(yaw),sz=Math.cos(yaw)
 for(const [bx,bz,bw,bd] of blocks){
  if(bw<.35&&bd<.35||Math.abs(x-bx)>run+bw+.2||Math.abs(z-bz)>run+bd+.2)continue
  if(bw<.18||bd<.18)continue
  let near=0,far=run
  if(Math.abs(sx)>.00001){
   const t=(bx-x)/sx,w=(bw+.14)/Math.abs(sx)
   near=Math.max(near,t-w);far=Math.min(far,t+w)
  }else if(Math.abs(bx-x)>bw+.14)continue
  if(Math.abs(sz)>.00001){
   const t=(bz-z)/sz,d=(bd+.14)/Math.abs(sz)
   near=Math.max(near,t-d);far=Math.min(far,t+d)
  }else if(Math.abs(bz-z)>bd+.14)continue
  if(far>=near&&near>0)run=near
 }
 if(run<dist*Math.cos(rise)-.001)lift=Math.sqrt(Math.max(0,dist*dist-run*run))
 const floor=ground(x,z)
 const underRoof=x>23.4&&x<28.1&&z>68&&z<123
 const belowBridge=Math.abs(x-10)<3.2&&Math.abs(z+206)<11&&eye<3
 const y=clamp(floor+.79+jy*.55+lift,floor+.29,underRoof?2.37:belowBridge?4.67:40)
 camera.position.set(x+sx*run,y,z+sz*run)
 const tilt=Math.atan2(y-floor-.79-jy*.55,run)
 camera.rotation.set(-tilt+.205*clamp(run/3,0,1),-yaw,0,'YXZ')
 lens(camera,54+16*portrait)
}
function illuminate(cam,dt,a=x,b=z){
 update(a,b,time,renderer,software&&quality==='auto'?'fast':quality,air?height:eye,dt,air,cam,night)
 player.shade(renderer,cam===camera?jy:0,night,quality!=='fast')
}
function shoot(pose=2){
 if(!player||modal())return
 picker(false);location();clear()
 const spot=zone
 const portrait=spot>=0
 const cam=camera.clone(),body=player.root
 const oldPos=body.position.clone(),angle=body.rotation.y,markers=beacons.root.visible
 const output=document.createElement('canvas')
 const factor=renderer.getPixelRatio()
 const w=portrait?1600:view.width,h=portrait?1000:view.height
 output.width=w;output.height=h
 try{
  beacons.root.visible=false
  if(portrait){
   pedestrians.root.visible=false
   const [,a,b,turn,up]=spots[spot]
   const side=[0,9,16,20,22].includes(spot)?1.56:1.27
   const distance=spot===0?4.07:3.78
   const y=spot===0?2.12:spot===1?1.38:1.42-up*3.77
   const cx=a-Math.sin(turn)*distance+Math.cos(turn)*side
   const cz=b+Math.cos(turn)*distance+Math.sin(turn)*side
   cam.position.set(cx,y,cz)
   cam.rotation.set(up,-turn,0,'YXZ')
   cam.fov=spot===1?65:[4,18,22].includes(spot)?61:54;cam.aspect=w/h;cam.updateProjectionMatrix()
   body.position.set(a,ground(a,b,0),b)
   body.rotation.y=Math.atan2(cx-a,cz-b)+.1
   player.update(0,0,0,pose)
   illuminate(cam,0,a,b)
   renderer.setPixelRatio(1);renderer.setSize(w,h,false)
  }
  renderer.render(scene,cam)
  const g=output.getContext('2d')
  g.drawImage(view,0,0,w,h)
  if(portrait){
   const shade=g.createLinearGradient(0,h-163,0,h)
   shade.addColorStop(0,'#16232d00');shade.addColorStop(1,'#0b243880')
   g.fillStyle=shade;g.fillRect(0,h-163,w,163)
   g.fillStyle='#fffaf0';g.font='44px Diary,KaiTi';g.fillText('灭建国游郑科',48,h-44)
   g.font='bold 26px Microsoft YaHei';g.textAlign='right'
   g.fillText(spots[spot][0]+'　·　'+seasons[season][0]+(night?'夜':'日'),w-43,h-46)
  }
 }finally{
  body.position.copy(oldPos);body.rotation.y=angle
  beacons.root.visible=markers
  pedestrians.root.visible=true
  if(portrait){
   player.update(0,0,jy,0)
   renderer.setPixelRatio(factor);resize()
   illuminate(camera,0)
   renderer.render(scene,camera)
  }
 }
 $('flash').animate([{opacity:.82},{opacity:0}],{duration:320})
 if(portrait)album.capture(output,spot,season,night,pose)
 else{download(output.toDataURL(),$('location').textContent);toast('已拍摄风景，靠近地图上的打卡点可收集合照')}
}

async function start(){
 renderer=new T.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const device=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL 2'
 software=/swiftshader|llvmpipe|basic render|software/i.test(device)
 $('gpu').textContent=software?'软件渲染 · 推荐用独立桌面版或开启浏览器硬件加速':device.replace(/^ANGLE\s*\([^,]*,\s*/,'').split(/ Direct3D| \(0x|, /)[0]
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 try{quality=localStorage.getItem('zit.quality.v2')||'auto'}catch{}
 setQuality(['auto','fast','high'].includes(quality)?quality:'auto')
 resize();window.onresize=resize
 try{
  season=clamp(parseInt(localStorage.getItem('zit.mjg.season'))||0,0,3)
  night=localStorage.getItem('zit.mjg.night')==='true'
 }catch{}
 changeSeason(season,night)
 ;[update,player,album]=await Promise.all([
  createWorld(renderer,software),createPlayer(scene),
  createAlbum({spots,visited,icon,travel,shoot,count,clear})
 ])
 beacons=createBeacons(scene,spots,visited,icon,ground)
 pedestrians=createPedestrians({scene,blocks,ground,spots})
 initMap();tick(performance.now())
 document.body.classList.add('ready')
 $('load').style.opacity=0;setTimeout(()=>$('load').hidden=true,490)
}
start().catch(e=>{console.error(e);$('load').innerText='三维场景加载失败，请使用支持 WebGL 2 的浏览器并开启硬件加速。'})

function setQuality(v){
 quality=v;adaptive=1;slow=0
 try{localStorage.setItem('zit.quality.v2',v)}catch{}
 document.querySelectorAll('[data-quality]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.quality===v)})
 renderer.shadowMap.enabled=quality==='high'||(quality==='auto'&&!software)
 renderer.shadowMap.needsUpdate=true;resize()
}
const mapScale=1.67,mapCX=690,mapCY=546
function showMap(){
 if(tourTime>=0)touring()
 $('spots').replaceChildren()
 const g=$('atlas').getContext('2d'),s=mapScale
 g.drawImage(mapImage,(548-mapCX/s)*2.5,(469-mapCY/s)*2.5,1380*2.5/s,920*2.5/s,0,0,1380,920)
 g.font='bold 27px Microsoft YaHei';g.textAlign='center'
 g.fillStyle='#193f41';g.fillText('N →',1311,50)
 spots.forEach(([n,a,b],i)=>{
  const btn=document.createElement('button')
  btn.classList.toggle('done',visited.has(i))
  btn.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b><span class="spotName">'+n+'</span><span class="distance">'+meters(Math.hypot(x-a,z-b))+'</span>'+icon(visited.has(i)?'check':'go')
  btn.onclick=()=>travel(i);$('spots').append(btn)
  const px=mapCX+mapPins[i][0]*s,py=mapCY+mapPins[i][1]*s
  g.fillStyle=visited.has(i)?'#137566':'#21425b';g.beginPath();g.arc(px,py,25,0,PI*2);g.fill()
  g.strokeStyle='white';g.lineWidth=4;g.stroke();g.fillStyle='white';g.fillText(i+1,px,py+9)
  g.strokeStyle='#fff9e9';g.lineWidth=7;g.lineJoin='round'
  const name=i===21?'工程训练中心':i===20?'活动中心':i===22?'机械工程':n
  g.strokeText(name,px,py+57);g.fillStyle='#163345';g.fillText(name,px,py+57)
 })
 arrow(g,mapCX+x*s,mapCY+z*s,yaw,.92)
 clear();$('map').showModal();$('map').scrollTop=0
}
$('atlas').onclick=e=>{
 const r=e.target.getBoundingClientRect()
 const a=(e.clientX-r.x)*1380/r.width-mapCX,b=(e.clientY-r.y)*920/r.height-mapCY
 const d=mapPins.map(([x,z])=>Math.hypot(a-x*mapScale,b-z*mapScale-11))
 if(Math.min(...d)<66)travel(d.indexOf(Math.min(...d)))
}
function travel(i){
 if(tourTime>=0)touring()
 $('map').close();clear()
 if(air)toggleFlight()
 ;[,x,z,yaw]=spots[i]
 heading=-yaw+.09
 pitch=i?Math.min(.107,spots[i][4]-.057):-.076
 zoom=5;jy=vy=0;eye=1.86
 clearTimeout(toastTimer);$('toast').classList.remove('show')
 location();miniMap();compassDraw();view.focus()
}

function toggleFlight(){
 if(tourTime>=0){touring();return}
 air=!air
 if(!air){
 if(!free(x,z)||Math.abs(x-10)<3&&Math.abs(z+206)<20){
 outer:for(let r=1;r<84;r++)for(let a=0;a<PI*2;a+=.25){
 let tx=x+r*Math.sin(a),tz=z+r*Math.cos(a)
 if(tx>-378&&tx<368&&tz>-280&&tz<161&&free(tx,tz)&&!(Math.abs(tx-10)<3&&Math.abs(tz+206)<20)){x=tx;z=tz;break outer}
 }}
 pitch=-.076
 }else{pitch=-.56;toast('航拍模式 · 滚轮调高度，滑动转向')}
 $('bird').classList.toggle('on',air);$('bird').innerHTML=icon(air?'walk':'fly');tip('bird',air?'返回地面 · V':'航拍 · V')
}
function tip(id,t){$(id).dataset.tip=t;$(id).setAttribute('aria-label',t)}
function clear(){releaseLook();picker(false);keys.clear();joyX=joyY=0;$('stick').firstChild.style.transform='';touches.clear()}
function jump(){if(jy==0&&!air)vy=6.3}
$('bird').onclick=toggleFlight;$('foot').onclick=()=>album?.show();$('mini').onclick=$('where').onclick=showMap
$('guideFly').onclick=()=>{$('guide').close();touring()}
$('guideFull').onclick=()=>{$('guide').close();$('full').click()}
$('help').onclick=()=>{clear();$('guide').showModal()}
$('pause').textContent=paused?'继续环境动画':'暂停环境动画'
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'继续环境动画':'暂停环境动画'}
$('jump').onpointerdown=jump
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
 d.onclose=()=>{if(!modal())view.focus()}
})
$('snap').onclick=()=>shoot()
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('请使用浏览器全屏功能')}}
document.onfullscreenchange=()=>{let f=!!document.fullscreenElement;$('full').innerHTML=icon(f?'shrink':'full');tip('full',f?'退出全屏 · F':'全屏 · F')}
let audio,loop
$('sound').onclick=async()=>{
 if(!audio){
 audio=new AudioContext()
 let buf=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate),d=buf.getChannelData(0),a=0
 for(let i=0;i<d.length;i++)d[i]=a=.982*a+.009*(Math.random()-.5)
 let wind=audio.createBufferSource();wind.buffer=buf;wind.loop=true;wind.connect(audio.destination);wind.start()
 const birds=()=>{
 if(audio.state!='running'||night||season===3)return
 let f=1900+Math.random()*1000
 for(let j=0;j<3;j++){
 let t=audio.currentTime+.19*j,o=audio.createOscillator(),g=audio.createGain()
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(1.22-.13*j),t+.072);o.frequency.exponentialRampToValueAtTime(f*.8,t+.125)
 g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(.022,t+.028);g.gain.exponentialRampToValueAtTime(.00001,t+.125)
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.13)
 }}
 loop=setInterval(birds,5500);setTimeout(birds,230);await audio.resume()
 }else if(audio.state=='running')await audio.suspend();else await audio.resume()
 let on=audio.state=='running';$('sound').innerHTML=icon(on?'audio':'mute');tip('sound',on?'关闭环境音':'开启环境音')
}
window.addEventListener('keydown',e=>{
 if(e.key==='Alt'){
  if(!e.repeat){e.preventDefault();releaseLook();document.body.classList.add('cursorFree')}
  return
 }
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(!player)return
 if(modal()){
  if(e.code==='KeyM')$('map').close()
  if(e.code==='KeyB'&&!$('postcard').open)$('album').close()
  return
 }
 if(e.code==='Escape')picker(false)
 if(e.code==='KeyB'&&tourTime<0&&!e.repeat)album.show()
 if(e.code==='KeyT'&&!e.repeat)changeSeason((season+1)%4,night)
 if(e.code==='KeyN'&&!e.repeat)changeSeason(season,!night)
 if(e.code.startsWith('Arrow')||e.code=='Space')e.preventDefault()
 if(e.repeat)return
 keys.add(e.code)
 if(e.code=='Space')jump()
 if(e.code=='KeyR')travel(0)
 if(e.code=='KeyM')showMap()
 if(e.code=='KeyP')$('snap').click()
 if(e.code=='KeyY'&&!air&&tourTime<0){
  $('hud').classList.remove('hiddenHud')
  sayLine()
 }
 if(e.code=='KeyF')$('full').click()
 if(e.code=='KeyV')toggleFlight()
 if(e.code=='KeyG')touring()
 if(e.code=='Escape'){if(tourTime>=0)touring();$('hud').classList.remove('hiddenHud')}
 if(e.code=='F3'){e.preventDefault();statsOn=!statsOn;$('fps').hidden=!statsOn}
 if(e.code=='KeyH'&&tourTime<0)$('hud').classList.toggle('hiddenHud')
})
$('auto').onclick=$('leave').onclick=touring
 document.querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>{setQuality(b.dataset.quality);$('guide').close();toast('画质已切换 · '+b.textContent)})
window.onkeyup=e=>{
 keys.delete(e.code)
 if(e.key==='Alt'){document.body.classList.remove('cursorFree');mousePoint=null}
}
window.onblur=()=>{document.body.classList.remove('cursorFree');clear()}
const touches=new Map()
// Unlocked movement works without a click, including in embedded previews.
// Locking is optional and only removes the screen edge for long turns.
let mousePoint=null
const canLock=!!view.requestPointerLock&&!window.claude?.use
$('lockHint').hidden=!canLock||!matchMedia('(any-pointer:fine)').matches
function releaseLook(){
 mousePoint=null
 if(document.pointerLockElement===view)document.exitPointerLock()
}
function canLook(e){
 return player&&tourTime<0&&!modal()&&$('seasons').hidden&&!document.hidden&&
  !e.altKey&&!document.body.classList.contains('cursorFree')
}
function look(dx,dy){
 yaw+=dx*.0035
 pitch=clamp(pitch-dy*.0024,air?-1.54:-1.13,air?.16:.285)
}
view.onpointerleave=()=>{mousePoint=null}
view.onpointerdown=e=>{
 if(tourTime>=0){touring();return}
 if(e.pointerType==='mouse'){
  if(!canLook(e)||e.button!==0||document.pointerLockElement===view)return
  view.focus()
  // Sandboxed browser previews can prohibit pointer lock. Ordinary
  // pointer movement does not depend on it.
  if(canLock){
   try{view.requestPointerLock()?.catch(()=>{})}catch{}
  }
  return
 }
 view.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,[e.clientX,e.clientY])
}
document.addEventListener('pointerlockchange',()=>{
 mousePoint=null
 if(document.pointerLockElement===view){
  if(modal()||tourTime>=0||document.body.classList.contains('cursorFree'))releaseLook()
  else toast('已锁定鼠标，按 Esc 释放')
 }
})
document.addEventListener('mousemove',e=>{
 if(document.pointerLockElement===view&&canLook(e))look(e.movementX,e.movementY)
})
view.onpointermove=e=>{
 if(e.pointerType==='mouse'){
  if(document.pointerLockElement===view||!canLook(e)){mousePoint=null;return}
  if(mousePoint)look(e.clientX-mousePoint[0],e.clientY-mousePoint[1])
  mousePoint=[e.clientX,e.clientY]
  return
 }
 if(!touches.has(e.pointerId))return
 let [a,b]=touches.get(e.pointerId)
 if(touches.size==2){
 let [c,d]=Array.from(touches.values()).find(p=>p!==touches.get(e.pointerId))
 const change=Math.hypot(a-c,b-d)-Math.hypot(e.clientX-c,e.clientY-d)
 if(air)height=clamp(height+change*.28,54,240)
 else zoom=clamp(zoom+change*.017,3.65,9)
 }else{
 yaw-=(e.clientX-a)*.0044
 pitch=clamp(pitch+(e.clientY-b)*.0038,air?-1.54:-1.13,air?.16:.285)
 }
 touches.set(e.pointerId,[e.clientX,e.clientY])
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>touches.delete(e.pointerId)
view.onwheel=e=>{if(air)height=clamp(height+e.deltaY*.076,54,240);else zoom=clamp(zoom+e.deltaY*.004,3.65,9)}
const stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 const r=stick.getBoundingClientRect(),u=e.clientX-r.x-56,v=e.clientY-r.y-56,len=Math.max(36,Math.hypot(u,v))
 joyX=u/len;joyY=v/len;stick.firstChild.style.transform='translate('+36*joyX+'px,'+36*joyY+'px)'
}
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=()=>{joyX=joyY=0;stick.firstChild.style.transform=''}



