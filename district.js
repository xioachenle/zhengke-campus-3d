import {campusExtras} from './campusExtras.js'

// Local axes agree with the east gate reference image. +X points to the north wing.
export function district(api){
 const {T,box,item,base,cylinder,block,panel,canvas,textMap,floor,plots,tree,range,bush,hedge,building,glass}=api
 const umbrella=new T.ConeGeometry(1,1,9),PI=Math.PI,canopyGeo=new T.BoxGeometry()
 const thin=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,base,0,false)
 const sign=(t,x,y,z,w,h,vertical=false,brush=true,angle=0,color='#fcf4ca')=>panel(textMap(t,vertical,color,brush),x,y,z,w,h,angle)
 function bust(x,z,n){
  block(x,z,1.48,1.3)
  box(x,.21,z,1.56,.4,1.15,0x4b5860)
  box(x,1.05,z,.92,1.41,.73,0x792f23)
  sign(n,x,1.14,z+.38,.84,.28,false,false)
  for(let [y,w,h,d] of [[1.84,.48,.16,.22],[2,.29,.21,.18],[2.28,.22,.31,.224]])item(bush,base,x,y,z,w,h,d,0x303b3c)
 }
 // Integrated Teaching Building: pass through the two-storey gate into the quadrangle.
 plots.push([101,-239,63,54,'综合教学楼'])
 block(101,-264,60,6)
 for(let s of [-1,1]){
  block(101+23.6*s,-245,13.5,42)
  block(101+24*s,-217,17.6,16)
  block(101+18*s,-207,.7,6.3)
  for(let j=1;j<=5;j+=2)block(101+s*2.54*j,-214.5,.55,.58)
  hedge(101+s*10,.68,-239,7,1,32)
  for(let j=0;j<4;j++)tree(101+s*11,-228-j*7,range(6,9),1,true)
  for(let z of [-203,-193,-184])tree(101+s*21,z,11,0,true)
  for(let i=0;i<6;i++){
   let a=i*PI/3
   item(bush,base,101+s*2.1+.39*Math.cos(a),1,-201+.39*Math.sin(a),.16,.11,.62,0x507333,PI/2-a,.3)
  }
  item(cylinder,base,101+s*2.1,.37,-201,.39,.73,.39,0x9a431d)
 }
 for(let j=0;j<4;j++)box(101,.094+j*.16,-205-j*.34,34,.18,.36,0xb9aba0)
 floor(101,-233,35,55,.68,'tile')
 floor(101,-192,45,27,.048,'tile')
 sign('综合教学楼',101,9.37,-210.77,1.94,8.15,true)
 sign('大数据与人工智能学院',101,12.18,-260.56,15,.61)
 bust(101,-201,'邓稼先')
 // Maker Center
 plots.push([286,-36,76,24,'众创中心'])
 block(286,-37,76,18);block(286,-25.4,20,9.4)
 for(let s of [-1,1]){
  block(286+s*33.8,-29,8.4,16)
  for(let j=0;j<6;j++)block(286+s*(10+j*3.9),-24.94,.53,.53)
  for(let j=0;j<9;j++)item(bush,base,288+s*(5+j*.46),.41,-18+1.86*j,.41,.41,.41,0xb4afa2)
  for(let i=0;i<4;i++)tree(286+s*23.5,-15+i*9,range(8.2,11),0,true)
  hedge(286+s*26.6,.57,4,3,1,38)
 }
 sign('众创中心',281.5,15.5,-21.09,2.58,12.5,true)
 let english=canvas(850,100,(g,w,h)=>{g.fillStyle='#ffe69b';g.font='66px Georgia';g.fillText('MAKER  CENTER',15,76)})
 panel(english,284.08,15.91,-21.075,10.9,1.23).rotation.z=-PI/2


 floor(286,1,78,60,.041,'tile')
 for(let i=-4;i<=4;i++)thin(289+2.4*i,.061,-9,.075,.02,18,0x537a97)
 // Science centre and audiovisual centre
 const brick=0xa76549
 building(150,-94,83,17,21,null,1)
 plots.push([150,-94,83,17,'科教中心'])
 floor(150,-60,14,51,.073,'tile')
 for(let j=-12;j<=12;j++){
  const a=150+j*3.1
  box(a,9.75,-84.94,.34,19.52,1.34,brick)
  if(j%2==0){
   box(a,20.8,-85.14,.38,3.65,1.31,brick)
   if(Math.abs(j)>2&&j%4==0)for(let k=0;k<3;k++){
     thin(a+1.08,6.2+k*3.26,-84.7,.92,.67,.7,0xc1bbb1)
     item(cylinder,base,a+1.23,6.2+k*3.26,-84.3,.236,.09,.236,0x696c69,0,PI*.5,0,false)
   }
  }
 }
 for(let h of [18.1,22.5])box(150,h,-85,83,.71,1.31,brick)
 box(150,5.83,-84,13,1.7,1.44,brick)
 box(150,2.22,-84.35,10,4.42,.57,0x2a4153)
 for(let i=-4;i<=4;i++)thin(150+i,2.1,-84,.066,4.15,.07,0x858588)
 box(150,4.25,-83.5,11,.6,3,0x5e3029)
 sign('科教中心',150,5.82,-83.23,9,1.33)
 sign('郑 州 科 技 园',150,24.38,-84.48,27,3.27,false,false,0,'#bb5820')
 for(let j=-2;j<=2;j++)thin(150+5.35*j,23.95,-84.92,.075,2.71,.09,0x5e5f61)
 for(let i of [-1,1]){
  hedge(150+i*13,.69,-60,11,1.23,32)
  for(let j=0;j<5;j++)tree(150+i*13,-70+6*j,range(11,14),2,true)
  building(150+33*i,-130,14,51,19,null,1)
 }
 bust(150,-63,'科教中心')
 building(150,-165,86,17,19,null)
 plots.push([150,-165,86,17,'电教中心'])
 box(167,8.16,-153,18,16.32,8,0xffffff,glass())
 block(167,-153,18,8)
 for(let i=0;i<=8;i++){
  thin(158+2.25*i,8,-148.91,.07,16,.12,0x97bec9)
  thin(167,i*2,-148.92,18,.085,.12,0xb6c3c7)
 }
 sign('电教中心',160.8,9.7,-148.76,2.05,9,true)
 box(143,4.63,-151,30,.63,5.41,0xe8dfc4)
 for(let j=0;j<5;j++){
  box(129+j*6.62,2.31,-149,.51,4.64,.5,0xe4dbc3);block(129+j*6.62,-149,.5,.5)
 }
 for(let i=0;i<64;i++)thin(129+i*.46,5.51,-148.41,.04,1.1,.04,0x756b62)
 thin(143.55,6,-148.42,29,.073,.052,0x91816b)
 floor(150,-130,53,56,.054,'tile')
 for(let s of [-1,1])for(let i=0;i<4;i++)tree(150+s*20,-117-i*7,10,3)
 // Red granite motto monument by the basketball court
 for(let j=0;j<3;j++)box(91,.079+j*.152,62,14-j,.16,4.5-j*.6,0xb8af97)
 box(91,1.67,62,11.5,2.32,.85,0x922323)
 block(91,62,14,4.5);plots.push([91,62,14,4.5,'校训花坛'])
 sign('博学笃行 明德至善',91,1.74,62.46,10.51,1.14)
 hedge(91,.59,63.11,11.58,.39,.86,2)
 for(let x of [101,191])for(let j=0;j<16;j++){
  const z=44+j*4
  box(x,1.87,z,.09,3.75,.09,0x21665e)
  if(j%6==0)box(x,3.31,z,.1,6.62,.1,0x286371)
 }
 for(let x of [101,191])for(let h of [.46,3.54])box(x,h,76,.075,.08,64,0x196561)
 // South grandstand looks west onto the athletics field
 const cx=-13
 plots.push([cx,-73,90,11,'南苑看台'])
 block(cx,-73,90,11.7)
 box(cx,1.43,-73,90,2.91,11,0xd6d2c8)
 for(let i=-6;i<=6;i++)thin(i*4.88,12.5,-52.59,.12,12.91,.15,0xd5d5d0)
 for(let j=0;j<20;j++)thin(cx-42+j*4.35,1.53,-78.59,2.8,.91,.2,0x34404a)
 for(let s of [-1,1])for(let k=0;k<11;k++){
  for(let j=0;j<5;j++){
   let x=cx+s*(18+j*5.84)
   box(x,3.1+k*.39,-78+k*.87,5.77,.43,.91,[0x165968,0x2b9aaf,0xf6cb3c,0xe4a92e,0xb43f34][j])
  }
 }
 box(cx,5.1,-70,30,5.12,6.8,0xcec9b2)
 for(let i=-4;i<=4;i++)box(cx+i*3.53,6.25,-75,.3,6.94,.31,0x70767b)
 item(new T.BoxGeometry(),base,cx,9.64,-73,34,.48,13,0xe3e2db,0,.103)
 box(cx,4.41,-78.73,16,5.54,.3,0x1e5583)
 sign('郑 州 科 技 学 院',cx,4.53,-78.96,14,1.72,false,false,PI)
 // Glazing, back and service roof of the library
 box(0,12.63,-51.91,64,13.68,.44,0xffffff,glass())
 for(let j=-7;j<=7;j++)box(j*4.56,12.23,-52.38,.74,16,.69,0xe2d4bb)
 for(let j=0;j<4;j++)box(0,6+j*3.41,-52.22,65,.49,.3,0xd7caae)
 for(let x of [-25,16,27])box(x,20.9,-40,8,2.1,6,0xddcfbb)
 // The walkway canopy terminates inside the pedestrian checkpoint.
 for(let k=0;k<=11;k++){
  let z=69+4.5*k
  for(let i of [23.8,27.6])thin(i,1.38,z,.08,2.76,.09,0x787e89)
  thin(25.7,2.62,z,4.4,.079,.088,0x818f98)
  for(const s of [-1,1]){
    item(canopyGeo,base,25.7+s*1.63,2.36,z,.054,.84,.066,0x98a8b1,0,0,.73*s,false)
    if(k===11)continue
    item(canopyGeo,base,25.7+s*1.07,2.88,z+2.25,2.33,.1,4.5,k%2?0x718da8:0x829db4,0,0,-.21*s)
    thin(25.7+s*2.18,2.58,z+2.25,.065,.21,4.5,0x567799)
  }
 }
 for(let x of [23.8,27.6])for(let y of [.5,1.18])thin(x,y,93.75,.074,.091,49.5,0x87959c)
 // Main path continues through the two gaps beside the entrance flowerbed.
 floor(92.7,72.5,16.42,64,.058,'tile')
 for(let s of [-1,1]){
  for(let j=0;j<5;j++)tree(46*s,130-j*12,range(11,16),3,true)
  for(let j=0;j<4;j++)tree(25*s,26-j*7,range(7,10),3,true)
 }
 // South retail courtyard, walkway bridge and training workshops
 floor(11,-238,60,49,.047,'tile')
 plots.push([9,-244,51,32,'郑科公园','park'])
 for(let i=0;i<5;i++){
   let x=-12+i*11,c=[0x7b463d,0xe5d0ac,0x6e8b72,0xb64b38,0x837252][i]
   box(x,3.83,-251,10.87,7.66,14,c)
   box(x,2.18,-243.96,9.98,3.87,.57,0x315263)
   for(let j=-4;j<=4;j++)thin(x+j*1.18,2.15,-243.61,.085,3.95,.14,0xc4b098)
   box(x,4.18,-243.49,10.6,.23,3,0xf6e3c4)
   box(x,7.61,-250,11.19,.57,14.91,0xe8e1d6)
   sign(['咖 啡','面 馆','郑 科 公 园','茶 饮','烘 焙'][i],x,5.99,-243.94,7,1.25,false,false)
   block(x,-251,11,15)
   if(i===2)continue
   let z=-235+3*(i%2)
   item(cylinder,base,x,1.64,z,.053,3.3,.053,0x695347)
   item(umbrella,base,x,3.4,z,2.68,1.02,2.68,c)
   item(cylinder,base,x,.82,z,.92,.13,.92,0x955f38)
   for(let k=0;k<4;k++)item(cylinder,base,x+1.41*Math.cos(k*1.571),.28,z+1.41*Math.sin(k*1.571),.39,.59,.39,c)
   block(x,z,3.5,3.5)
 }
 for(let s of [-1,1]){
  for(let k=0;k<4;k++)tree(11+s*28,-228-k*9,10,0,true)
  hedge(11+s*20,.59,-224,8,1.1,3)
 }
 // A through route below the elevated footbridge
 plots.push([10,-206,6,30,'南苑天桥'])
 box(10,5.35,-206,5.82,.54,22,0xc5bcaf)
 for(let side of [-1,1]){
  for(let j=0;j<26;j++){
   let z=-206+side*(11.2+j*.38),h=(26-j)*.207
   box(10,h/2,z,5.8,h,.4,0xc4bfb9)
   for(let s of [-1,1])thin(10+2.82*s,h+.53,z,.06,1.05,.36,0x8a7062)
  }
  for(let i=0;i<29;i++)thin(10+side*2.85,6.12,-216.7+.76*i,.09,1.22,.09,0x5a656b)
  for(let y of [6.18,6.75])thin(10+side*2.85,y,-206,.093,.096,22,0x5a656b)
  for(let x of [7.28,12.72]){
   box(x,2.61,-206+side*8,.46,5.22,.55,0xc6baa7)
   block(x,-206+side*8,.5,.56)
  }
 }
 campusExtras(api)
}
