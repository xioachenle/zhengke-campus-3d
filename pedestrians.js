import * as T from 'three'
import {shadowX,shadowZ} from './sunlight.js'

const {sin,cos,PI,sqrt,atan2,hypot}=Math
const {clamp,smoothstep}=T.MathUtils
const cream=0xfff7df,ink=0x272439
// Shirt, trousers, bag, hair and hairstyle. Clothes don't change as a
// pedestrian moves between the different levels of detail.
const outfits=[
 [0xe5942c,0x314769,0x26506c,0x302431,0],
 [0xf4908a,0x415173,0xf2d4a0,0x513337,1],
 [0x4386bb,0x2b4052,0xeb9735,0x241f2c,2],
 [0x3c998c,0x374563,0xede6cc,0x252039,3],
 [0xf8e6cb,0x677f9f,0xac3d42,0x553231,4],
 [0x995fb3,0x313754,0x5a3452,0x281d26,1],
 [0xda5148,0x2c435e,0x454564,0x362430,0],
 [0x7ac6da,0x92604a,0x32405a,0x352035,3]
]

// One thin ground decal for contact, plus a soft directional shadow by day.
function shadeMap(){
 const n=64,bytes=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const r=((x+.5)/32-1)**2+((y+.5)/32-1)**2
  bytes.set([255,255,255,Math.round(255*Math.max(0,1-r)**1.65)],(x+n*y)*4)
 }
 const map=new T.DataTexture(bytes,n,n)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

export function createPedestrians({scene,blocks,ground,spots}){
 const root=new T.Group()
 root.name='校园行人'
 scene.add(root)
 const people=[]
 // Clip each proposed walking corridor to the longest clear stretch. Include
 // the width of both people when planning a side-by-side outing.
 function walk(x,z,X,Z,look,offset=.21,pair=false,speed=1.14){
  const len=hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len
  const spans=[],space=pair?.99:.59
  for(const [bx,bz,w,d] of blocks){
   const a=bx-x,b=bz-z
   if(!dx&&Math.abs(a)>w+space||!dz&&Math.abs(b)>d+space)continue
   const rx=dx?(w+space)/Math.abs(dx):Infinity,rz=dz?(d+space)/Math.abs(dz):Infinity
   const tx=dx?a/dx:0,tz=dz?b/dz:0
   const start=Math.max(0,tx-rx,tz-rz),end=Math.min(len,tx+rx,tz+rz)
   if(start<end)spans.push([start,end])
  }
  let front=0,start=0,length=0
  spans.push([len,len])
  spans.sort((a,b)=>a[0]-b[0])
  for(const [a,b] of spans){
   if(a-front>length){start=front;length=a-front}
   front=Math.max(front,b)
  }
  if(length<6)return
  const angle=atan2(dx,dz),dayOnly=people.length%3===1
  for(const side of pair?[-1,1]:[0]){
   people.push({x:x+dx*start+side*.47*dz,z:z+dz*start-side*.47*dx,dx,dz,
    length,speed,angle,offset,side,look:(look+(side===1?1:0))%8,dayOnly})
  }
 }
 function chat(x,z,angle,look){
  const dayOnly=people.length%3===0
  for(const side of [-1,1]){
   people.push({x:x+side*.67*sin(angle),z:z+side*.67*cos(angle),
    angle:angle+(side===1?PI:0)+side*.25,side,look:(look+(side===1?1:0))%8,dayOnly})
  }
 }

 // Keep the school name and the spawn point in the centre of the frame.
 chat(-5.65,146.4,.93,0)
 walk(12,143.4,-12,151,3,.23,true,1.04)
 walk(-13,135.2,13,135.2,2,.07)
 walk(20.55,130,20.55,145,5,.31)
 for(const s of [-1,1]){
  walk(s*26,43,s*26,116,s<0?2:6,.23,true)
  walk(s*19.5,113,s*19.5,45,s<0?4:7,.15)
  chat(s*28,79,.41,s>0?4:6)
  walk(s*17,34,s*17,69,s<0?0:3,.6)
 }
 chat(6.35,60.6,1.25,1)
 walk(-6.5,64,-6.5,26,2,.08,true)
 walk(5.6,25,5.6,50,6,.58)
 walk(-52,36,66,36,4,.43,true)
 walk(63,41,-48,41,0,.18)
 walk(-60,23,-18,23,7,.55)
 walk(21,26,53,26,2,.3,true)

 // Main avenues, workshops, dining halls, dorms and the science district.
 for(const [j,x] of [-372,-254,-136,82,208].entries()){
  walk(x,148,x+110,148,j,.4,true)
  walk(x+102,35,x,35,j+3,.54,true)
  walk(x,-60,x+110,-60,j+1,.33)
 }
 for(const x of [-319,-257,-80,80,213,371]){
  walk(x+1,-170,x+1,-72,7,.76)
  walk(x-2,-47,x-2,109,3,.2,true)
 }
 for(const [i,[x,z,X,Z]] of [
  [-172,27,-95,27],[-226,24,-177,24],[-139,92,-95,92],[-228,97,-152,97],
  [-162,141,-110,141],[-363,140,-270,140],[-176,-205,-60,-205],
  [-231,-208,-325,-208],[95,-183,95,-201],[106,-208,106,-253],
  [166,-204,200,-204],[127,-124,168,-124],[154,-82,154,-38],
  [285,27,285,-16],[305,21,305,-14],[119,25,180,25],
  [87,68,87,99],[107,111,164,111],[227,145,309,145],
  [220,78,356,78],[352,-187,226,-187],[-9,-229,29,-229]
 ].entries())walk(x,z,X,Z,i,(i*.31+.4)%1,i%3!==0,1.09+i%4*.09)
 // Faster warm-up runs along the straights and across the playing fields.
 walk(-44,-88,17,-88,2,.18,true,2.32)
 walk(25,-175,-53,-175,6,.35,false,2.56)
 walk(-51,-122,26,-122,0,.31,false,2.05)
 walk(327,-199,261,-199,7,.2,true,2.3)
 walk(261,-260,326,-260,4,.16,false,2.1)
 walk(159,46,159,105,3,.67,false,1.72)
 walk(116,106,116,46,1,.28,false,1.93)
 walk(255,-146,320,-146,5,.7,false,1.78)
 walk(274,-78,297,-78,3,.32)
 for(const [x,z,angle,id] of [
  [-127,37,.44,5],[-100,42,1,2],[-213,37,1,3],[-131,95,.4,4],
  [145,34,1.4,2],[293,13,1.1,0],[108,-194,1.38,6],[144,-52,1.5,3],
  [155,-120,1,4],[-26,-131,.68,4],[277,-217,1.1,2],[141,97,.9,6],
  [-75,-208,1,0],[250,147,1,3],[-318,147,1,7],[146,111,1.1,1]
 ])chat(x,z,angle,id)

 // New students walk small closed routes around their original study spots.
 // Each stop either reads, looks at a phone, or simply turns towards the
 // next leg. Seated students keep their true seat height only at the bench.
 function stroll(stops,look,speed,phase,dayOnly){
  const ramp=.45
  const cues=stops.map((stop,i)=>{
   const next=stops[(i+1)%stops.length]
   const length=hypot(next.x-stop.x,next.z-stop.z)
   const heading=atan2(next.x-stop.x,next.z-stop.z)
   return {...stop,next,length,heading,dx:sin(heading),dz:cos(heading),
    move:length/speed+ramp,wait:stop.wait||0}
  })
  cues.forEach(cue=>{cue.angle=cue.face??cue.heading})
  cues.forEach((cue,i)=>{cue.nextAngle=cues[(i+1)%cues.length].angle})
  const total=cues.reduce((sum,cue)=>sum+cue.wait+cue.move,0),start=cues[0]
  people.push({x:start.x,z:start.z,dx:start.dx,dz:start.dz,angle:start.angle,
   speed,offset:0,side:0,look,dayOnly,range:Math.max(...stops.map(s=>hypot(s.x-start.x,s.z-start.z))),
   wander:{cues,total,ramp,phase:(phase||0)*total}})
 }
 // Quiet readers at the entrance and around the library plaza.
 stroll([
  {x:-28.45,z:126.6,wait:4.4,face:.48,pose:'book'},
  {x:-28.45,z:122.2,wait:.55},{x:-27.55,z:122.2,wait:.8},{x:-27.55,z:127,wait:.65}
 ],4,.93,.07,true)
 stroll([
  {x:28.5,z:116,wait:3.3,face:-1.1,pose:'phone'},
  {x:28.5,z:112,wait:.55},{x:29.4,z:112,wait:.75},{x:29.4,z:116,wait:.55}
 ],1,.98,.43,false)
 stroll([
  {x:-7.8,z:42.5,wait:4.4,face:.7,pose:'book'},
  {x:-7.8,z:47.6,wait:.55},{x:-6.2,z:47.6,wait:.75},{x:-6.2,z:42.6,wait:.6}
 ],3,.94,.22,true)
 stroll([
  {x:7.8,z:56.5,wait:3.3,face:-.55,pose:'phone'},
  {x:7.4,z:61.5,wait:.55},{x:8.2,z:61.5,wait:.75},{x:8.2,z:52.8,wait:.65}
 ],7,.99,.66,false)
 // Students sitting on the avenue benches leave the slats clear by stepping
 // straight to the adjacent lane before strolling along it and returning.
 function studySeat(x,z,look,activity,phase,strollZ,speed){
  const side=Math.sign(x),lane=side*(side>0?29.35:27.85)
  stroll([
   {x,z,wait:activity==='book'?4.8:4.1,face:-side*PI/2,pose:activity,seat:true},
   {x:lane,z,wait:.55},
   {x:lane,z:strollZ,wait:activity==='book'?3.2:3.0,pose:activity},
   {x:lane,z,wait:.55}
  ],look,speed,phase,activity==='book')
 }
 studySeat(-30.47,110.55,0,'book',.06,114.8,.94)
 studySeat(30.47,90.45,2,'phone',.36,86.2,1)
 studySeat(-30.47,71.55,4,'phone',.62,67,.98)
 studySeat(30.47,51.45,6,'book',.88,55.9,.93)

 const material=new T.MeshLambertMaterial()
 const batches=[]
 function batch(geo,n,mat=material){
  const mesh=new T.InstancedMesh(geo,mat,n*people.length)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.frustumCulled=false
  mesh.receiveShadow=mat===material
  root.add(mesh);batches.push(mesh)
  return mesh
 }
 const fine=batch(new T.SphereGeometry(1,12,9),16)
 const oval=batch(new T.SphereGeometry(1,8,5),48)
 const body=batch(new T.LatheGeometry([[0,-1],[.83,-1],[1,-.8],[.96,.58],[.88,.82],[.61,1],[0,1]].map(p=>new T.Vector2(...p)),10),22)
 const distant=batch(new T.SphereGeometry(1,6,4),22)
 const props=batch(new T.BoxGeometry(1,1,1),6)
 const shadow=batch(new T.PlaneGeometry(1,1).rotateX(-PI/2),3,new T.MeshBasicMaterial({
   map:shadeMap(),transparent:true,depthWrite:false,toneMapped:false,opacity:.48
 }))
 const colors=new Map(),pivot=new T.Object3D(),local=new T.Object3D()
 const matrix=new T.Matrix4(),face=new T.Matrix4()
 let frame,near,round,limb
 function draw(mesh,c,x,y,z,w,h,d,rx=0,rz=0){
  local.position.set(x,y,z);local.rotation.set(rx,0,rz)
  local.scale.set(w,h,d);local.updateMatrix()
  mesh.setMatrixAt(mesh.count,matrix.multiplyMatrices(frame,local.matrix))
  if(!colors.has(c))colors.set(c,new T.Color(c))
  mesh.setColorAt(mesh.count++,colors.get(c))
 }
 function segment(mesh,c,x,y,z,X,Y,Z,width){
  const length=hypot(X-x,Y-y,Z-z)
  draw(mesh,c,(x+X)/2,(y+Y)/2,(z+Z)/2,width,length/2+.014,width,
   atan2(Z-z,Y-y),-Math.asin((X-x)/length))
 }
 function person(p,x,z,angle,time,gait,dist,pose,seated){
  const [shirt,pants,bag,hair,cut]=outfits[p.look]
  const skin=[0xffcb9d,0xffdaba,0xeeb287,0xf9c7a1][p.look%4]
  const scale=p.height,runner=p.speed>1.6,skirt=!runner&&(cut===1||cut===3)
  const phase=p.phase+time*(p.speed||0)/(runner?1.87:1.12)/scale
  const wave=cos(phase*2*PI),breath=sin(time*2.4+p.phase*6)
  const stroke=runner?.397:.28
  const stance=stroke*(1-4*(phase%.5))*gait
  const floor=ground(x,z,0)
  const hip=seated?((p.seat??.6415)-floor)/scale+.079:
   .08+sqrt(.733**2-stance*stance)+(runner?.046*gait:0)
  pivot.position.set(x,floor,z)
  pivot.rotation.set(0,angle,0);pivot.scale.setScalar(scale);pivot.updateMatrix()
  frame=pivot.matrix
  near=dist<26
  const mid=dist<48
  round=mid?oval:distant;limb=mid?body:distant
  const lean=runner?.097:.023,top=hip+.56+breath*.006
  if(seated){
   // Lower legs fold forward from the bench, with soles resting on the path.
   const knee=hip-.035,foot=.079,fold=.36
   for(const s of [-1,1]){
    segment(limb,pants,s*.101,hip,0,s*.101,knee,fold,.096)
    segment(limb,pants,s*.101,knee,fold,s*.101,foot,fold+.035,.079)
    draw(round,cream,s*.101,foot,fold+.078,.091,.079,.156)
    if(near)draw(oval,shirt,s*.101,foot+.019,fold+.085,.095,.032,.088)
   }
  }
  draw(limb,shirt,0,hip+.289,lean*.4,.218,.309,.143,-lean)
  if(skirt){
   draw(limb,pants,0,hip-.071,0,.257,.195,.182)
   if(mid)draw(limb,pants,0,hip-.195,0,.27,.084,.195)
  }else draw(limb,pants,0,hip-.017,0,.194,.079,.146)
  if(mid){
   draw(round,skin,0,top+.03,lean,.093,.12,.089)
   draw(round,cream,0,top+.003,lean,.139,.048,.134)
   if(!runner){
    draw(body,bag,0,hip+.303,lean*.5-.18,.186,.222,.098)
    draw(body,shirt,0,hip+.212,lean*.5-.266,.142,.079,.04)
    if(near)draw(oval,cream,0,hip+.38,lean*.5-.271,.037,.031,.009)
   }
  }
  for(const s of [-1,1]){
   if(!seated){
   const step=(phase+(s>0?.5:0))%1
   const lift=Math.max(0,-sin(2*PI*step))*gait
   const footZ=stroke*(step<.5?1-4*step:-cos(2*PI*(step-.5)))*gait
   const footY=.08+lift*(runner?.235:.117)
   const flex=sqrt(Math.max(0,.372**2-((hip-footY)**2+footZ**2)/4))
   const kneeY=(hip+footY)/2+flex*footZ/.74,kneeZ=footZ/2+flex
   const axis=s*.101
   draw(limb,skirt?skin:pants,axis,(hip+kneeY)/2,kneeZ/2,skirt?.081:.096,.202,skirt?.081:.096,-atan2(kneeZ,hip-kneeY))
   draw(limb,skirt?cream:pants,axis,(footY+kneeY)/2,(footZ+kneeZ)/2,.079,.201,.079,atan2(kneeZ-footZ,kneeY-footY))
   draw(round,cream,axis,footY-.007,footZ+.043,.091,.079,.156,lift*.34)
   if(near)draw(oval,shirt,axis,footY+.012,footZ+.05,.095,.032,.088,lift*.34)
   }
   if(pose&&!seated){
    const phone=pose==='phone',handX=s*(phone?.064:.157)
    const handY=top-(phone?.215:.31)+breath*.004,handZ=phone?.345:.39
    segment(limb,shirt,s*.233,top-.064,lean,s*.25,top-.34,.095,.083)
    segment(limb,shirt,s*.25,top-.34,.095,handX,handY,handZ,.07)
    if(mid){
     draw(oval,skin,handX,handY,handZ,.055,.065,.047,-.5)
     draw(oval,bag,s*.139,top-.153,.099+lean*.7,.03,.167,.039,-.19)
    }
    continue
   }
   // Swing the arm opposite its leg. Friends gesture and turn to listen.
   const chatting=!p.speed&&s===p.side
   const swing=s*wave*gait*(runner?.89:.51)+.025*breath
   const bend=swing+(runner?1.24:chatting?1.35+breath*.31:.26)
   const elbowY=top-.064-.28*cos(swing),elbowZ=lean+.28*sin(swing)
   draw(limb,shirt,s*.233,top-.064-.14*cos(swing),lean+.14*sin(swing),.086,.172,.087,-swing)
   draw(limb,shirt,s*.245,elbowY-.122*cos(bend),elbowZ+.122*sin(bend),.073,.143,.073,-bend)
   if(mid){
    draw(oval,skin,s*.245,elbowY-.267*cos(bend),elbowZ+.267*sin(bend),.059,.079,.056,-bend)
    if(!runner)draw(oval,bag,s*.139,top-.153,.099+lean*.7,.03,.167,.039,-.19)
   }
  }
  if(mid&&pose){
   if(pose==='phone'){
    draw(props,ink,0,top-.203,.347,.102,.172,.024,-.3)
    draw(props,0x87b1c4,0,top-.2,.333,.077,.136,.006,-.3)
   }else{
    // Two cream page blocks form an open book, held between both hands.
    for(const s of [-1,1]){
     draw(props,bag,s*.083,top-.329,.382,.173,.025,.22,.48,s*.09)
     draw(props,cream,s*.083,top-.312,.39,.161,.018,.205,.48,s*.09)
    }
   }
  }
  local.position.set(0,top+.252,lean)
  local.rotation.set((pose?.2:0)+.039*breath,-p.side*(.19+.21*breath),p.side*.045*breath)
  local.scale.setScalar(1);local.updateMatrix()
  frame=face.multiplyMatrices(frame,local.matrix)
  draw(near?fine:round,skin,0,0,0,.228,.249,.214)
  draw(near?fine:round,hair,0,.096,-.041,.251,.222,.237)
  if(!mid)return
  if(cut===1)draw(oval,hair,0,-.084,-.19,.251,.258,.122)
  if(cut===3){
   draw(oval,hair,0,.169,-.29,.119,.238,.11,.51)
   draw(oval,shirt,0,.23,-.213,.089,.073,.087)
  }
  if(cut===2||runner){
   draw(oval,shirt,0,.183,-.005,.264,.156,.242)
   draw(oval,shirt,0,.131,.206,.242,.033,.158)
  }else{
   draw(oval,hair,.075,.152,.126,.161,.105,.101,0,-.43)
   draw(oval,hair,-.122,.116,.127,.122,.093,.082,0,.63)
  }
  if(!near)return
  for(const s of [-1,1]){
   draw(oval,skin,s*.221,-.027,-.006,.043,.061,.042)
   draw(oval,hair,s*.197,.058,.073,.044,cut===1?.181:.107,.083)
   draw(oval,ink,s*.085,-.028,.195,.024,.038,.017)
   draw(oval,cream,s*.085+.006,-.013,.21,.007,.009,.005)
   draw(oval,hair,s*.085,.038,.198,.036,.009,.011,0,-s*.09)
   draw(oval,0xf0957a,s*.133,-.073,.158,.029,.012,.013)
   draw(oval,0x9f5440,s*.013,-.103,.197,.018,.005,.005,0,s*.31)
  }
 }

 const reserved=[...spots,...people.filter(p=>!p.speed).map(p=>['',p.x,p.z])]
 people.forEach((p,i)=>{
  p.height=.902+.084*(i*.618%1)
  p.phase=i*.787%1
  p.pass=0
  // Leave room for the photo positions and the students talking in groups.
  p.nearby=reserved.filter(([,x,z])=>hypot(x-p.x,z-p.z)<(p.length||p.range||0)+3)
 })
 function clear(x,z){
  for(let i=0;i<blocks.length;i++){
   const b=blocks[i]
   if(Math.abs(x-b[0])<b[2]+.33&&Math.abs(z-b[1])<b[3]+.33)return false
  }
  return true
 }
 function turn(a,b,k){
  const arc=((b-a+PI)%(2*PI)+2*PI)%(2*PI)-PI
  return a+arc*k
 }
 const sunHeading=atan2(shadowX,shadowZ),slope=hypot(shadowX,shadowZ)
 const onGround=new T.Matrix4()
 function update(px,pz,t,night,air,camera){
  for(const mesh of batches)mesh.count=0
  // Use the actual shortened camera boom when backing into a wall. The
  // corridor narrows towards the lens, with clearance for shoulders.
  const eye=!air&&camera?.position
  const cx=eye?eye.x-px:0,cz=eye?eye.z-pz:0
  const boom2=cx*cx+cz*cz,floor=ground(px,pz,0)
  for(const p of people){
   if(night&&(p.dayOnly||p.speed>1.6))continue
   let {x,z,angle,speed}=p,gait=0,pose=p.activity??null,seated=p.seat!==undefined
   const patrol=p.wander
   if(patrol){
    // Closed small-range route. Pause, turn towards the next leg, then walk
    // with the same two-phase stride as the campus walkers.
    const {cues,total,ramp}=patrol
    let u=(((t+patrol.phase)%total)+total)%total
    for(const cue of cues){
     if(u<cue.wait){
      x=cue.x;z=cue.z;angle=cue.angle;pose=cue.pose??null;seated=!!cue.seat
      break
     }
     u-=cue.wait
     if(u<cue.move){
      const d=u<ramp?speed*u*u/(2*ramp):
       u<cue.move-ramp?speed*(u-ramp/2):
       cue.length-speed*(cue.move-u)**2/(2*ramp)
      x=cue.x+cue.dx*d;z=cue.z+cue.dz*d
      gait=clamp(Math.min(u,cue.move-u)/ramp,0,1)
      angle=u<ramp?turn(cue.angle,cue.heading,smoothstep(u,0,ramp)):
       u>cue.move-ramp?turn(cue.heading,cue.nextAngle,smoothstep(u,cue.move-ramp,cue.move)):
       cue.heading
      pose=null;seated=false
      break
     }
     u-=cue.move
    }
   }else if(speed){
    // Trapezoidal speed profile, short idle, then turn on the spot.
    const ramp=.42,move=p.length/speed+ramp,period=move+1.24
    const clock=t+move*p.offset,u=clock%period
    const reverse=Math.floor(clock/period)%2
    const dist=u<ramp?speed*u*u/(2*ramp):
     u<move-ramp?speed*(u-ramp/2):
     u<move?p.length-speed*(move-u)**2/(2*ramp):p.length
    const along=reverse?p.length-dist:dist
    x+=p.dx*along;z+=p.dz*along
    gait=clamp(Math.min(u,move-u)/ramp,0,1)
    angle+=PI*(reverse+smoothstep(u,move+.12,period-.12))
   }
   const dist2=(px-x)**2+(pz-z)**2
   if(dist2>98**2)continue
   if(speed&&!patrol){
    // Step aside for a player crossing the route. Hold the chosen side
    // until they have passed to prevent oscillation at the centreline.
    let ax=px,az=pz,dist=air?Infinity:dist2
    for(const [,sx,sz] of p.nearby){
     const r=(x-sx)**2+(z-sz)**2
     if(r<dist){ax=sx;az=sz;dist=r}
    }
    if(dist<9){
     const lateral=(x-ax)*p.dz-(z-az)*p.dx
     if(!p.pass)p.pass=Math.sign(lateral)||1
     const delta=p.pass*clamp(1.15-p.pass*lateral,0,1.45)*(1-smoothstep(dist,.64,9))
     if(delta&&clear(x+p.dz*delta,z-p.dx*delta)){
      x+=p.dz*delta;z-=p.dx*delta
     }
    }else p.pass=0
   }
   if(!air){
    const dx=x-px,dz=z-pz
    if(dx*dx+dz*dz<.75**2)continue
    if(boom2>.01){
     const u=clamp((dx*cx+dz*cz)/boom2,0,1)
     if((dx-cx*u)**2+(dz-cz*u)**2<(.9-.48*u)**2&&
        floor+(eye.y-floor)*u<ground(x,z,0)+2.1)continue
    }
   }
   const dist=air?Math.max(50,sqrt(dist2)):sqrt(dist2)
   person(p,x,z,angle,t,gait,dist,pose,seated)
   frame=onGround.makeRotationY(sunHeading).setPosition(x,ground(x,z,0)+.006,z)
   draw(shadow,0x202239,0,0,0,1.03,1,.88)
   if(!night){
    const height=seated?p.height*.78:p.height
    draw(shadow,0x343450,0,.001,.95*slope*height,.86,1,2.37*slope*height)
    if(dist<48)draw(shadow,0x353451,0,.001,1.68*slope*height,.65,1,.9)
   }
  }
  for(const mesh of batches){
   mesh.visible=mesh.count>0
   if(!mesh.count)continue
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,mesh.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }
 }
 return {root,update,roamers:people.filter(p=>p.wander)}
}
