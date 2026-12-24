// East gate viewed from the street. Both halls face +Z, with service windows
// on the side facing the road. Distances are visual estimates in scene metres.
export function eastGate({T,scene,box,item,base,cylinder,block,panel,canvas,plots,glass,floor,hedge}){
 const steel=0xbac5ce,trim=0xeff1ee,slate=0x344456,charcoal=0x182a37
 // One atlas and one geometry for signs, badges, readers and arrows.
 const decals=[]
 function decal(map,x,y,z,w,h,yaw=0){
   decals.push({map,x,y,z,w,h,yaw})
 }
 function finishSigns(){
   const tiles=new Map(),positions=[],uv=[],indices=[]
   let left=0,top=0,row=0
   const atlas=canvas(2048,1024,g=>{
     const maps=[...new Set(decals.map(d=>d.map))].sort((a,b)=>b.image.height-a.image.height)
     for(const {image} of maps){
       const scale=image.height>500?.90:1
       const w=Math.ceil(image.width*scale),h=Math.ceil(image.height*scale)
       if(left+w+8>2048){left=0;top+=row;row=0}
       if(top+h+8>1024)throw Error('Entrance sign atlas is full')
       g.drawImage(image,left+4,top+4,w,h)
       tiles.set(image,[(left+4)/2048,1-(top+4+h)/1024,w/2048,h/1024])
       left+=w+8;row=Math.max(row,h+8)
     }
   })
   for(const {map,x,y,z,w,h,yaw} of decals){
     const [u,v,du,dv]=tiles.get(map.image),n=positions.length/3
     for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
       const dx=w*(i-.5)
       positions.push(x+dx*Math.cos(yaw),y+h*(j-.5),z-dx*Math.sin(yaw))
       uv.push(u+i*du,v+j*dv)
     }
     indices.push(n,n+1,n+2,n,n+2,n+3)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
   const signs=new T.Mesh(geo,new T.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false}))
   signs.userData.label=true
   geo.computeBoundingSphere();signs.position.copy(geo.boundingSphere.center)
   geo.translate(-signs.position.x,-signs.position.y,-signs.position.z)
   scene.add(signs)
   decals.length=0
 }
 const blue=0x16488e,red=0xe22d31,gold=0xf5bd36,stone=0xd8d5cb
 const sides=[-1,1],pi=Math.PI,ball=new T.SphereGeometry(1,14,9),cube=new T.BoxGeometry()
 const thin=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,base,0,false)
 const rod=(x,y,z,r,h,c)=>item(cylinder,base,x,y,z,r,h,r,c,0,0,0,false)
 const slat=(x,y,z,w,h,d,c,angle)=>item(cube,base,x,y,z,w,h,d,c,0,0,angle,false)
 const glazing=glass()
 const badge=canvas(256,256,g=>{
   g.fillStyle='#164483';g.beginPath();g.arc(128,128,126,0,2*pi);g.fill()
   g.strokeStyle='#fff';g.lineWidth=7;g.stroke()
   g.beginPath();g.moveTo(128,41);g.quadraticCurveTo(142,55,195,61)
   g.lineTo(195,120);g.quadraticCurveTo(195,179,128,210)
   g.quadraticCurveTo(61,179,61,120);g.lineTo(61,61)
   g.quadraticCurveTo(110,55,128,41);g.stroke()
   g.fillStyle='#fff';g.font='bold 82px Microsoft YaHei,sans-serif';g.textAlign='center';g.fillText('安',128,150)
 })
 function plaque(text,w,h){
   return canvas(w,h,(g,W,H)=>{
     const grad=g.createLinearGradient(0,0,0,H)
     grad.addColorStop(0,'#2358a7');grad.addColorStop(1,'#0d3273')
     g.fillStyle=grad;g.fillRect(0,0,W,H)
     g.lineWidth=H*.029;g.strokeStyle='#dbeaf5';g.strokeRect(H*.05,H*.05,W-H*.10,H*.90)
     g.fillStyle='white';g.font='bold '+H*.57+'px Microsoft YaHei,sans-serif'
     g.textAlign='center';g.textBaseline='middle';g.fillText(text,W/2,H*.54,W-H*.36)
   })
 }
 const notice=canvas(256,288,(g,w,h)=>{
   g.fillStyle='#f1f0e3';g.fillRect(0,0,w,h)
   g.fillStyle='#144989';g.fillRect(0,0,w,56)
   g.textAlign='center';g.font='bold 32px Microsoft YaHei,sans-serif'
   g.fillStyle='white';g.fillText('出入须知',128,40)
   g.fillStyle='#3f5670'
   for(let i=0;i<10;i++)g.fillRect(18,80+18*i,i%4===3?146:216,6)
 })
 const stoneTint=[0xe0dcd2,0xd7d4cb,0xe4e0d7,0xdeddd4]
 function hall(s){
   const x=33.52*s,z=121.65,front=z+4.45,inner=x-s*3.4
   const right=s>0
   block(x,z,6.86,8.98)
   plots.push([x,z,6.86,8.98,right?'东一门北岗亭':'东一门南岗亭'])
   box(x,.16,z,7.45,.25,9.52,0x99958e)
   box(x,.7,z,6.8,.97,8.9,stone)
   box(x,.4,z,6.86,.27,8.98,slate)
   box(x,2.17,z,6.7,2.01,8.8,0xffffff,glazing)
   box(x,3.4,z,6.8,.52,8.9,stone)
   // Stone mullions and small tiles at the corners, with recessed joints.
   for(const u of sides)for(const v of sides){
     box(x+u*2.96,2,z+v*4,.86,3.44,.87,0x989891)
     for(let k=0;k<5;k++)box(x+u*2.96,.7+k*.665,z+v*4,.93,.647,.96,stoneTint[(k+2+v)%4])
   }
   for(const v of sides){
     for(let j=-2;j<=2;j++)thin(x+j*.995,2.17,z+v*4.44,.074,2.07,.105,trim)
     for(let j=-3;j<=3;j++)thin(x+v*3.39,2.16,z+j*.97,.125,2.06,.071,trim)
     thin(x,2.73,z+v*4.46,5.21,.066,.094,trim)
     thin(x+v*3.39,2.73,z,.132,.066,7.21,trim)
     for(let k=0;k<4;k++)thin(x+v*3.42,1.96,z+1.48+k*.104,.11,1.52,.065,0x596775)
   }
   for(let y of [1.18,3.14])box(x,y,z,6.96,.12,9.06,trim)
   // Shadow gap, cantilevered cap and rail around the roof.
   box(x,3.73,z,7.14,.35,9.18,charcoal)
   box(x,3.97,z,8.34,.18,10.86,0x9c9a92)
   box(x,4.39,z,8.38,.71,10.92,0x8b8b85)
   for(let j=0;j<8;j++)for(const v of sides)
     thin(x+(j-3.5)*1.055,4.39,z+v*5.477,1.04,.682,.07,stoneTint[j%4])
   for(let j=0;j<10;j++)for(const v of sides)
     thin(x+v*4.2,4.39,z+(j-4.5)*1.098,.075,.682,1.078,stoneTint[(j+1)%4])
   box(x,4.77,z,8.55,.099,11.07,trim)
   box(x,4.83,z,8.17,.05,10.64,0x7f8788)
   for(const v of sides){
     thin(x,5.1,z+v*5.31,8.18,.038,.046,steel)
     thin(x+v*4.07,5.1,z,.046,.038,10.65,steel)
     for(let i=-3;i<=3;i++)rod(x+i*1.34,4.96,z+v*5.31,.024,.3,steel)
     for(let i=-3;i<=3;i++)rod(x+v*4.07,4.96,z+i*1.47,.024,.3,steel)
   }
   // Door inset in the front wall, handles, low step and doorway light.
   box(x+.5*s,1.55,front+.065,1.91,2.59,.17,slate)
   box(x+.5*s,1.56,front+.16,1.72,2.35,.06,0xffffff,glazing)
   thin(x+.5*s,1.56,front+.196,.061,2.43,.052,steel)
   for(const u of sides)rod(x+.5*s+u*.117,1.42,front+.26,.027,.53,trim)
   box(x+.5*s,.15,front+.5,2.31,.19,.58,stone)
   box(x+.5*s,3.46,front+.11,1.19,.094,.22,0xfff6d9)
   const number=canvas(200,200,g=>{
     g.fillStyle='#164888';g.beginPath();g.arc(100,100,96,0,pi*2);g.fill()
     g.lineWidth=6;g.strokeStyle='#eaf2fa';g.stroke()
     g.fillStyle='#fff';g.textAlign='center';g.font='bold 88px Microsoft YaHei,sans-serif'
     g.fillText(right?'1号':'2号',100,130,150)
   })
   decal(number,x-2.96*s,2.86,front+.055,.63,.63)
   decal(notice,x-2.96*s,1.93,front+.054,.69,.78)
   decal(notice,inner-.059*s,2.08,z+4,.72,.84,-s*pi/2)
   // The blue fascia and the three lanterns belong to the pedestrian side.
   if(right){
     box(x,4.38,z+5.59,7.49,.87,.19,blue)
     decal(plaque('郑 州 科 技 学 院 警 务 室',1360,148),x,4.38,z+5.7,7.45,.85)
     for(let i=-1;i<=1;i++){
       const a=x+i*1.67,b=z+5.03
       rod(a,3.71,b,.018,.38,slate)
       item(ball,base,a,3.42,b,.436,.34,.436,0xe31c28)
       for(const v of sides)rod(a,3.42+v*.298,b,.18,.078,gold)
       rod(a,2.986,b,.038,.24,gold)
     }
   }
   // Faceted columns carrying the inside overhang.
   for(const v of sides){
     box(inner-s*.39,1.97,z+v*4.48,.55,3.85,.68,stone)
     for(let k=0;k<5;k++)thin(inner-s*.39,.5+k*.69,z+v*4.48,.568,.027,.698,0xa19f98)
     thin(inner-s*.39,.79,z+v*4.48,.57,.21,.706,red)
   }
   hedge(x+s*4.62,.6,z,1.5,1.13,10.6)
   block(x+s*4.62,z,1.5,10.6)
 }
 for(const s of sides)hall(s)

 // The two freestanding boards mark the inside edges of the entrances.
 for(const s of sides){
   const x=s*16.72
   box(x,1.5,124.13,4.92,2.88,.17,s<0?0xe7e4dd:0xbc2022)
   block(x,124.13,4.92,.19)
   for(const edge of sides)rod(x+edge*2.46,1.5,124.13,.037,2.9,steel)
   const print=canvas(1024,600,(g,w,h)=>{
     const light=s<0
     const grad=g.createLinearGradient(0,0,w,h)
     grad.addColorStop(0,light?'#fff5e7':'#901031')
     grad.addColorStop(.62,light?'#f7f5ef':'#e92c30')
     grad.addColorStop(1,light?'#ffe1cb':'#a40e22')
     g.fillStyle=grad;g.fillRect(0,0,w,h)
     g.fillStyle=light?'#30588d':'#ffe2a2'
     g.font='bold 33px KaiTi,serif';g.fillText('郑 州 科 技 学 院',44,68)
     g.fillRect(45,84,237,2)
     for(const [i,c] of ['#efb142','#fc6227','#ce1427','#a21723'].entries()){
       g.fillStyle=c;g.beginPath();g.moveTo(0,467+i*33)
       g.bezierCurveTo(380,396,602,702+i*12,1024,380+i*37)
       g.lineTo(w,h);g.lineTo(0,h);g.fill()
     }
     g.textAlign='center'
     g.fillStyle=light?'#b82522':'#fff2ae'
     g.font='bold 79px Microsoft YaHei,sans-serif'
     g.fillText(light?'社会主义核心价值观':'踔厉奋发  勇毅前行',512,light?188:260)
     if(light){
       g.font='bold 45px Microsoft YaHei,sans-serif'
       ;['富强  民主  文明  和谐','自由  平等  公正  法治','爱国  敬业  诚信  友善'].forEach((line,i)=>g.fillText(line,512,278+i*69))
     }else{
       g.fillRect(167,306,690,2)
       g.font='bold 46px KaiTi,serif';g.fillText('明 德 至 善    博 学 笃 行',512,393)
     }
   })
   decal(print,x,1.5,124.225,4.92,2.88)
 }

 // Rounded stainless steel island booth and the portable white-blue cabin.
 const island=-23.52
 box(island,.135,126,2.84,.19,5.82,0xc9c9c6)
 block(island,126,2.84,5.82)
 for(const v of sides){
   item(cylinder,base,island,.132,126+v*2.91,1.42,.18,1.42,0xc9c9c6)
   block(island,126+v*3.33,2.42,1.04)
 }
 const kioskZ=125.7
 function capsule(y,w,h,d,c){
   box(island,y,kioskZ,w-d,h,d,c)
   for(const v of sides)item(cylinder,base,island+v*(w-d)/2,y,kioskZ,d/2,h,d/2,c)
 }
 capsule(.736,2.61,1.04,1.88,steel)
 capsule(.34,2.63,.16,1.91,slate)
 capsule(2,2.67,1.5,1.92,0x163446)
 capsule(1.23,2.68,.087,1.94,trim)
 for(let j=0;j<4;j++)capsule(2.76+j*.102,2.89+.032*j,.093,2.06+.032*j,j%2?trim:steel)
 for(const v of sides){
   box(island,2,kioskZ+v*.957,1.83,1.43,.09,0xffffff,glazing)
   for(let j=-1;j<=1;j++)thin(island+j*.913,2,kioskZ+v*1.012,.058,1.51,.064,steel)
   thin(island,2,kioskZ+v*1.012,1.86,.071,.072,trim)
   thin(island+v*1.34,2,kioskZ,.049,1.47,.06,steel)
 }
 decal(badge,island,.779,kioskZ+.955,.765,.765)
 const cabin=32.71,cz=129.36
 block(cabin,cz,2.24,1.94)
 box(cabin,.587,cz,2.19,1.07,1.91,blue)
 box(cabin,1.78,cz,2.07,1.36,1.79,0xffffff,glazing)
 for(const v of sides)for(const u of sides)box(cabin+v*1.04,1.76,cz+u*.89,.11,1.46,.117,trim)
 for(const y of [.19,1.08,2.4])box(cabin,y,cz,2.26,.1,1.98,trim)
 box(cabin,2.56,cz,2.57,.21,2.27,trim)
 box(cabin,2.695,cz,2.38,.067,2.12,steel)
 thin(cabin,1.74,cz+.943,.04,1.32,.069,trim)
 decal(badge,cabin,.642,cz+.969,.773,.773)
 decal(plaque('门 岗',320,110),cabin-1.111,.63,cz,1.42,.53,-pi/2)

 // Approach markings and modular painted steel pedestrian barriers.
 // Contact shading stays visible on low-end devices with shadow maps off.
 // A single static decal per side covers all barriers, feet and buildings.
 const contacts=[]
 const shade=(x,z,w,d,opacity=.34,blur=.21)=>contacts.push([x,z,w,d,opacity,blur])
 for(const v of sides){
   floor(v*23.02,131.1,13.14,27.27,.068,'tile',7.1)
   shade(v*33.52,121.65,8.13,10.22,.36,.76)
   shade(v*33.52,121.65,7.65,9.66,.42,.29)
   shade(v*16.72,124.13,5.17,.53,.42,.37)
   for(let k=0;k<6;k++)for(const xx of [18.2,28.83])
     thin(v*xx,.078,121+k*4.14,.109,.012,1.95,0xffce46)
 }
 shade(cabin,cz,2.41,2.04,.56)
 shade(island,126,2.9,7.58,.5,.36)
 // Paint the two reflective bands onto one hollow four-sided upright.
 const upright=new T.CylinderGeometry(1,1,1,4,1,true).rotateY(pi/4)
 const striped=new T.MeshLambertMaterial({map:canvas(16,128,g=>{
   g.fillStyle='#eff1ee';g.fillRect(0,0,16,128)
   g.fillStyle='#e22d31';for(const y of [18,82])g.fillRect(0,y,16,28)
 })})
 function fence(x,a,b){
   const count=Math.ceil((b-a)/3.25),span=(b-a)/count
   block(x,(a+b)/2,.105,b-a)
   shade(x+.12,(a+b)/2,.46,b-a,.19,.245)
   for(let i=0;i<=count;i++){
     const z=a+i*span
     thin(x,.12,z,.64,.066,.113,steel)
     shade(x,z,.71,.16,.51,.089)
     thin(x,.63,z,.066,1.085,.066,trim)
     if(i===count)break
     for(const y of [.28,1.16])thin(x,y,z+span/2,.047,.044,span,trim)
     for(let j=1;j<11;j++){
       const p=z+span*j/11
       item(upright,striped,x,.716,p,.026,.87,.026,0xffffff,0,0,0,false)
     }
   }
 }
 for(const x of [-28.93,-23.52,-18.1])fence(x,x===island?130.42:127.88,142.1)
 for(const x of [19.55,23.55,27.55,31.72])fence(x,x>30?130.59:127.72,141.32)
 for(const x of [-28.93,-18.1]){
   // Folded accordion barriers, parked outside the traffic lanes.
   for(let k=0;k<5;k++){
     const dx=x+Math.sign(x+23)*k*.31
     for(const v of sides)slat(dx,.71,142.39+.046*v,.074,1.27,.06,gold,.269*v)
     thin(dx,.163,142.39,.146,.16,.27,charcoal)
     thin(dx,.71,142.39,.154,.128,.184,slate)
   }
 }
 const cone=new T.CylinderGeometry(.04,.205,.64,10)
 for(let i=0;i<4;i++){
   const x=-31.45-1.61*i
   shade(x,143.39,.5,.51,.48,.13)
   thin(x,.105,143.39,.49,.103,.49,charcoal)
   item(cone,base,x,.46,143.39,1,1,1,0xf76b23)
   rod(x,.466,143.39,.14,.094,trim)
 }
 for(let i=0;i<7;i++){
   const x=31.64+i*1.34
   shade(x,142.6,.81,.79,.53,.19)
   item(ball,base,x,.483,142.6,.408,.421,.408,0x9ea6aa)
   rod(x,.135,142.6,.385,.186,0x858d94)
   block(x,142.6,.62,.62)
 }

 // Six cabinets form five openable pedestrian lanes. Both sides have readers.
 const gateZ=125.67
 const arrow=canvas(128,128,g=>{
   g.fillStyle='#112736';g.fillRect(0,0,128,128)
   g.strokeStyle='#38ffc1';g.lineWidth=14;g.lineJoin='round'
   g.beginPath();g.moveTo(22,75);g.lineTo(64,27);g.lineTo(106,75);g.moveTo(64,29);g.lineTo(64,109);g.stroke()
 })
 const screen=canvas(128,144,g=>{
   const background=g.createLinearGradient(0,0,120,144)
   background.addColorStop(0,'#428eb9');background.addColorStop(1,'#154472')
   g.fillStyle=background;g.fillRect(0,0,128,144)
   g.fillStyle='#dbf7ff';g.beginPath();g.arc(64,43,17,0,2*pi);g.fill()
   g.beginPath();g.arc(64,91,31,pi,2*pi);g.fill()
   g.font='bold 23px Microsoft YaHei,sans-serif';g.textAlign='center';g.fillText('请通行',64,126)
 })
 for(let j=0;j<=5;j++){
   const x=19.55+j*2
   shade(x,gateZ,.56,2.24,.66,.18)
   shade(x+.23,gateZ-.22,.92,2.4,.29,.26)
   block(x,gateZ,.43,2.17)
   box(x,.652,gateZ,.41,1.13,2.107,steel)
   box(x,.196,gateZ,.434,.18,2.137,slate)
   box(x,1.191,gateZ,.44,.071,2.17,charcoal)
   box(x,1.25,gateZ,.433,.061,2.116,0xdfe3e7)
   for(const v of sides){
     const z=gateZ+v*.814
     rod(x,1.361,z,.045,.231,slate)
     box(x,1.588,z,.231,.34,.11,charcoal)
     thin(x,1.558,z+v*.065,.185,.197,.023,0x38637b)
     if(v>0)decal(screen,x,1.558,z+.079,.184,.196)
     thin(x,1.719,z+v*.064,.041,.038,.02,0x84edd5)
     thin(x,1.014,gateZ+v*1.063,.33,.12,.04,0x26d79e)
     thin(x,.37,gateZ+v*1.062,.417,.119,.03,gold)
     for(let k=-1;k<=1;k++)slat(x+k*.126,.37,gateZ+v*1.083,.066,.133,.022,charcoal,-.477)
     thin(x+v*.209,.68,gateZ,.049,.87,.163,slate)
   }
   decal(arrow,x,.732,gateZ+1.068,.298,.298)
 }
 finishSigns()

 // Only the booms and gate leaves move. All moving parts share one draw call.
 // The static sun shadow map therefore never needs refreshing for an opening.
 const lanes=[],pieces=[]
 function lane(x,radius,reach,car=false){
   const lane={x,radius,reach,car,open:0,parts:[],pivot:new T.Object3D()}
   lanes.push(lane)
   return lane
 }
 function part(l,x,y,z,w,h,d,color){
   const local=new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)
   l.parts.push({index:pieces.length,local})
   pieces.push(color)
 }
 for(const side of sides){
   const x=island+side*1.67
   shade(x,gateZ,.48,.68,.6,.16)
   block(x,gateZ,.39,.49)
   box(x,.748,gateZ,.344,1.346,.441,slate)
   box(x,1.379,gateZ,.37,.169,.47,0x385e82)
   thin(x,1.02,gateZ+.223,.277,.128,.043,0x56efbd)
   thin(x,.658,gateZ+.232,.17,.48,.027,blue)
   const l=lane(x+side*1.89,2.217,8,true)
   l.side=side
   l.pivot.position.set(x,1.24,gateZ+.34)
   part(l,side*1.794,0,0,3.742,.154,.105,trim)
   for(let j=0;j<6;j++)part(l,side*(.29+.597*j),0,0,.288,.161,.112,red)
   part(l,0,0,0,.213,.236,.22,steel)
 }
 for(let j=0;j<5;j++){
   const x=20.55+2*j
   for(const side of sides){
     const l=lane(x,.99,5.82)
     l.side=side
     l.pivot.position.set(x-side*.75,.7,gateZ)
     part(l,.353*side,0,0,.698,.661,.056,0x69b6cc)
     part(l,.353*side,.286,0,.699,.051,.066,0xdaf2f2)
     part(l,.695*side,0,0,.032,.67,.068,steel)
   }
 }
 const mesh=new T.InstancedMesh(cube,base,pieces.length)
 pieces.forEach((color,i)=>mesh.setColorAt(i,new T.Color(color)))
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const transform=new T.Matrix4()
 function sync(l){
   const angle=l.side*T.MathUtils.smoothstep(l.open,0,1)*pi*.49
   if(l.car)l.pivot.rotation.z=angle
   else l.pivot.rotation.y=angle
   l.pivot.updateMatrix()
   for(const p of l.parts)mesh.setMatrixAt(p.index,transform.multiplyMatrices(l.pivot.matrix,p.local))
   mesh.instanceMatrix.needsUpdate=true
 }
 lanes.forEach(sync)
 for(const side of sides){
   const center=side*28.7
   const map=canvas(512,512,g=>{
     const scale=512/32
     for(const [x,z,w,d,opacity,blur] of contacts){
       if(x*side<0)continue
       g.shadowOffsetX=1024
       g.shadowBlur=blur*scale
       g.shadowColor='rgba(20,34,54,'+opacity+')'
       g.fillRect((x-center+16-w/2)*scale-1024,(z-129+16-d/2)*scale,w*scale,d*scale)
     }
   })
   panel(map,center,.075,129,32,32,0,-pi/2)
 }
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,2,gateZ),31)
 mesh.receiveShadow=true
 scene.add(mesh)
 return (px,pz,dt,air)=>{
   const distance=Math.abs(pz-gateZ)
   for(const l of lanes){
     const near=!air&&distance<l.reach&&Math.abs(px-l.x)<l.radius
     const next=T.MathUtils.clamp(l.open+dt*(near?(l.car?2.26:3.48):-1.8),0,1)
     if(next!==l.open){l.open=next;sync(l)}
   }
 }
}

