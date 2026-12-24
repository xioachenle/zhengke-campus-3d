// A tree is a woody trunk with interlocking layers at different heights.
// Bake leaf clusters once into a few reusable alpha-tested atlases.
export function garden({T,canvas,box,base,item,plane,block,trees,range,rand}){
 const PI=Math.PI
 let local=1880
 const r=()=>((local=Math.imul(local,16807)>>>0)/4294967296)
 const colors=['#152f24','#25452b','#3c5f2f','#517437','#628c45','#7e9f48','#a0b956','#c4d869']
 function canopy(kind){
  const fir=kind===3
  return canvas(512,512,g=>{
   const cells=[]
   // Distinct boughs leave gaps through which the rear layers show.
   // Conifers have downward-sweeping shelves with upturned tips.
   const twig=(x,y,cx,cy,X,Y,w)=>{
    g.strokeStyle='#493726';g.lineCap='round';g.lineWidth=w
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,X,Y);g.stroke()
   }
   if(fir){
    twig(256,450,257,235,255,26,5)
    for(let i=0;i<13;i++)for(const side of [-1,1]){
     const h=i/12,y=19+365*h+12*r(),w=(12+194*Math.pow(h,.82))*(.81+.19*r())
     const q=r()*.55,sag=w*(.23+r()*.18)
     twig(256,y,256+side*w*.63,y+sag*1.32,256+side*w,y+sag*.83,2.4)
     const count=14+Math.round(h*63)
     for(let k=0;k<count;k++){
      const u=r(),tip=Math.sqrt(1-u)
      cells.push([256+side*w*u,y+sag*u*(1.92-1.12*u)-r()*tip*36,
        6+(7+9*r())*tip,q+.48*r()])
     }
    }
   }else{
    for(let i=0;i<38;i++){
     const a=i*2.39996,d=Math.sqrt(i/38)*(.87+.13*r())
     const x=256+Math.cos(a)*d*178,y=252+Math.sin(a)*d*192
     const w=34+30*r(),q=r()*.7+.3*(1-d)
     twig(255,396,251+(x-256)*.37,320+(y-256)*.42,x,y,1.5+2*r())
     for(let k=0;k<24;k++){
      const t=r()*PI*2,b=Math.sqrt(r()),dx=w*b*Math.cos(t),dy=w*b*Math.sin(t)*.77
      if(k<5)twig(x,y+13,x+dx*.6,y+dy*.4+12,x+dx,y+dy,1.1)
      cells.push([x+dx,y+dy,9+r()*14,q+.31*r()-dy/w*.32])
     }
    }
   }
   cells.sort((a,b)=>a[3]-b[3])
   for(let [x,y,sz,q] of cells){
    let c=(1-y/512)*1.9+q*2.65+r()*.65
    for(let j=0;j<45;j++){
      const a=r()*6.28,l=Math.sqrt(r())*sz,dx=l*Math.sin(a),dy=l*Math.cos(a)
      let b=Math.max(0,Math.min(7,Math.floor(c-dy/sz*1.5+r()*1.8)))
      g.fillStyle=colors[b];g.beginPath();g.ellipse(x+dx,y+dy*.81,(fir?.9:1.4)+r()*1.45,2.4+r()*3.5,a,0,6.29);g.fill()
    }
    // Small bright sprays turn into blossom highlights in the spring shader.
    if(!fir&&q>.48&&r()<.64){
     g.fillStyle=colors[7]
     g.beginPath()
     for(let j=0;j<5;j++){
      const a=2*PI*j/5
      g.moveTo(x,y);g.ellipse(x+Math.cos(a)*3,y+Math.sin(a)*3,2.45,1.9,a,0,PI*2)
     }
     g.fill()
    }
   }
  })
 }
 const leaf=[0,3].map(i=>new T.MeshLambertMaterial({map:canopy(i),side:T.DoubleSide,alphaTest:.29,emissive:0x0a150a}))
 // Share the same alpha atlas and shadow silhouette between varieties.
 leaf.push(leaf[0].clone())
 ;['deciduous','fir','blossom'].forEach((name,i)=>leaf[i].userData.plant=name)
 const wood=new T.CylinderGeometry(.48,1,1,6,1,true)
 // Fluted buttress roots taper into the trunk. Bake bark streaks once for
 // the whole campus, using the local stream so tree locations never move.
 const stem=new T.CylinderGeometry(1,1,1,8,2,true)
 const pos=stem.attributes.position
 for(let i=0;i<pos.count;i++){
  const ring=Math.floor(i/9),j=i%8
  const scale=ring===2?(j%2?1.16:2.18):ring===1?.92:.47
  pos.setXYZ(i,pos.getX(i)*scale+(ring===1?.13:0),[.5,-.367,-.5][ring],pos.getZ(i)*scale)
  stem.attributes.uv.setY(i,[1,.133,0][ring])
 }
 stem.computeVertexNormals()
 const bark=new T.MeshLambertMaterial({map:canvas(192,512,g=>{
  const tone=g.createLinearGradient(0,0,0,512)
  tone.addColorStop(0,'#48362c');tone.addColorStop(.62,'#79614d');tone.addColorStop(1,'#45382e')
  g.fillStyle=tone;g.fillRect(0,0,192,512)
  for(let i=0;i<1690;i++){
   const x=r()*192,y=r()*570-55,w=1+r()*3,h=8+r()*70
   g.strokeStyle=i%3?'#321e1443':'#eed5a85a'
   g.lineWidth=w
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+6*r()-3,y+h*.45,x+4*r()-2,y+h);g.stroke()
  }
 })})
 // Bow each intersecting layer out from the trunk. The crown still has
 // parallax at oblique camera angles without a separate mesh per leaf.
 const spray=new T.PlaneGeometry(1,1,2,2)
 const vertices=spray.attributes.position
 for(let i=0;i<vertices.count;i++){
  const u=vertices.getX(i),v=vertices.getY(i)
  vertices.setZ(i,.14-.45*(u*u+v*v))
 }
 spray.computeVertexNormals()
 function bough(x,y,z,turn,reach,rise,radius){
  const w=radius,len=Math.hypot(reach,rise)
  item(wood,base,x+Math.sin(turn)*reach/2,y+rise/2,z+Math.cos(turn)*reach/2,
    w,len,w,0x5b4736,turn,Math.atan2(reach,rise))
 }
 const top=new T.PlaneGeometry();top.userData.overhead=true
 const ground=new T.MeshBasicMaterial({map:canvas(64,64,g=>{let c=g.createRadialGradient(32,32,0,32,32,32);c.addColorStop(0,'#112419a0');c.addColorStop(.43,'#182a2034');c.addColorStop(1,'#12371e00');g.fillStyle=c;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false})
 function tree(x,z,h=10,type=0,near=false){
  if(trees.some(([a,b])=>Math.abs(a-x)<1.45&&Math.abs(b-z)<1.45))return
  trees.push([x,z,type]);block(x,z,.53,.53)
  let fir=type===3,pop=type===2,spread=h*(pop?.29:fir?.7:range(.62,.86)),size=h*(pop||fir?.88:.66)
  // Keep every branch of the same tree in the same seasonal palette.
  const flowering=type===1||type===0&&(near||Math.sin(33*x+17*z)>.51||Math.abs(x)<48&&z>10)
  const crown=leaf[fir?1:flowering?2:0]
  // Preserve the exact global RNG calls even on the lightweight perimeter
  // trees. Extra variation uses the vegetation-only stream.
  const radius=h*(pop?.017:.022),lean=range(-.035,.035),angle=rand()*PI
  const detailed=near||(Math.abs(x)<385&&z<165&&z>-282)
  const tilt=Math.tan(lean),rootX=tilt*Math.sin(angle),rootZ=tilt*Math.cos(angle)
  item(detailed?stem:wood,detailed?bark:base,x+h*.28*rootX,h*.28,z+h*.28*rootZ,
    radius,h*.56,radius,detailed?(fir?0xd9dad5:0xfff6e9):0x524838,angle,lean)
  let tint=new T.Color().setRGB(range(.83,1.17),range(.94,1.21),range(.84,1.12))
  if(fir)tint.setRGB(.44+r()*.12,.62+r()*.22,.77+r()*.23)
  else if(type===1)tint.setRGB(1.22,1,.67)
  for(let i=0;i<3;i++){
    const turn=angle+PI*2*i/3,depth=fir?.53:pop?.6:1
    const y=h-size/2+(fir?.018:.052)*h*(r()-.5)
    item(detailed?spray:plane,crown,x,y,z,spread*range(.91,1.14),size,spread*depth,
      tint.clone().multiplyScalar(.84+.32*r()),turn,(fir?.06:.15)*(i-1),.07*(r()-.5))
  }
  if(near){
   // Offset sprays occupy a volume around the trunk, breaking the repeated
   // crossed silhouette when walking beside a tree or looking down on it.
   const count=fir?5:4
   for(let i=0;i<count;i++){
    const turn=angle+i*2.39996,level=i/(count-1)
    const reach=spread*(fir?.23*(1-level)+.035:.14+.055*r())
    const y=h*(fir?.43+level*.46:.61+.23*level)
    const w=spread*(fir?.79-.48*level:.44+.13*r())
    item(spray,crown,x+Math.sin(turn)*reach,y,z+Math.cos(turn)*reach,
      w,size*(fir?.32:.48),w,tint.clone().multiplyScalar(.86+.21*r()),
      turn,(i%2?1:-1)*(fir?.38:.52),.19*(r()-.5))
   }
   // Short root ridges and high forks use the shared wood geometry.
   for(let i=0;i<3;i++){
    const turn=angle+i*PI*2/3
    bough(x,.05,z,turn,radius*(2.5+r()),h*.032,radius*.38)
   }
  }
  if(detailed){
   for(let i=0;i<3;i++){
    const turn=i*2.094+angle+.4*r(),dx=Math.sin(turn),dz=Math.cos(turn)
    const y=h*((fir?.234:pop?.21:.292)+.037*i+.025*r())
    const bx=x+y*rootX,bz=z+y*rootZ
    const reach=spread*(.172+.068*r()),rise=h*(fir?.046:pop?.21:.13+.048*r())
    bough(bx,y,bz,turn,reach,rise,radius*.53)
    if(near&&!fir){
     const ux=bx+dx*reach,uz=bz+dz*reach
     const clusterY=h*range(.51,.72)
     for(const side of [-1,1]){
      const fork=turn+side*(.58+r()*.43),len=spread*(.09+r()*.063)
      bough(ux,y+rise,uz,fork,len,Math.max(.058*h,(clusterY-y-rise)*.68),radius*.266)
      // Smaller clusters break up the lower edge of the crown.
      const dist=len*.98
      item(spray,crown,ux+Math.sin(fork)*dist,clusterY+h*(r()-.62)*.13,uz+Math.cos(fork)*dist,
        spread*(.29+.14*r()),size*(.36+r()*.18),spread*.45,
        tint.clone().multiplyScalar(.73+.42*r()),fork,.27+r()*.43,.31*side)
     }
    }
   }
  }
  item(top,crown,x,h*.644,z,spread*.79,spread*.76,1,tint,angle,-PI*.47,0,false)
  item(plane,ground,x,.073,z,spread*.83,spread*.78,1,0xffffff,angle,-PI/2,0,false)
 }
 function hedgeMap(flowers){
  return canvas(512,256,g=>{
   g.fillStyle='#254a29';g.fillRect(0,0,512,256)
   for(let i=0;i<21200;i++){
    let x=r()*512,y=r()*256
    g.fillStyle=colors[Math.floor(r()*6)]
    g.beginPath();g.ellipse(x,y,1.8,4+r()*2,r()*PI,0,6.3);g.fill()
   }
   if(flowers)for(let i=0;i<2350;i++){
    let x=r()*512,y=r()*256
    g.fillStyle=flowers==1?['#801021','#b10e23','#ef2042','#ff5a51'][i%4]:['#f19323','#edce21','#ffee52','#fff671'][i%4]
    g.beginPath();g.ellipse(x,y,2+r()*3,2+r()*3,r()*PI,0,6.3);g.fill()
   }
  })
 }
 const hedges=[0,1,2].map(hedgeMap)
 const hedgeMats=new Map()
 function hedge(x,y,z,w,h,d,fl=0){
  const k=fl+'-'+Math.ceil(w/4)+'-'+Math.ceil(d/2)
  if(!hedgeMats.has(k)){
    let map=hedges[fl].clone();map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(Math.ceil(w/4),Math.ceil(d/2));map.needsUpdate=true
    hedgeMats.set(k,new T.MeshLambertMaterial({map}))
    hedgeMats.get(k).userData.plant='hedge'
  }
  box(x,y,z,w,h,d,0xffffff,hedgeMats.get(k))
 }
 // Break the straight edges of the entrance beds with little stands of
 // grass and daisies. Two crossed sprays share one cutout and one batch.
 const border=new T.MeshLambertMaterial({
  map:canvas(384,128,g=>{
   for(let i=0;i<165;i++){
    const x=8+r()*368,y=35+r()*81,dx=r()*48-24
    g.fillStyle=['#386133','#678c37','#a6bc53','#518436'][i%4]
    g.beginPath();g.moveTo(x-3,128);g.quadraticCurveTo(x-4,99,dx+x,y)
    g.quadraticCurveTo(x+5,107,x+3,128);g.fill()
   }
   for(let i=0;i<18;i++){
    const x=15+r()*354,y=11+r()*64
    g.beginPath();g.moveTo(x+4,128);g.lineTo(x,y)
    g.strokeStyle='#6c8f3d';g.lineWidth=2;g.stroke()
    g.fillStyle=i%3?'#fffbe2':'#ffd14e'
    for(let j=0;j<6;j++){
     const a=j*PI/3
     g.beginPath();g.ellipse(x+Math.cos(a)*5,y+Math.sin(a)*5,5,2.8,a,0,PI*2);g.fill()
    }
    g.fillStyle='#e98425';g.beginPath();g.arc(x,y,3.8,0,PI*2);g.fill()
   }
  }),side:T.DoubleSide,alphaTest:.4
 })
 border.userData.plant='hedge'
 border.userData.flowers=true
 function bed(x,z,w,d,front=false){
  box(x,.19,z,w,.33,d,0xe0d9ca)
  hedge(x,.53,z,w-.27,.49,d-.27)
  block(x,z,w,d)
  if(front){
   for(let [j,c] of [[-1,1],[0,2],[1,1]])hedge(x,.87,z+1.3*j,w-1,.27,1.3,c)
  }else{
   for(let i=0;i<3;i++)hedge(x,.81,z+d*.287*(i-1),w-1.08,.15,d*.283,1+i%2)
  }
  const alongX=w>d
  for(let side of [-1,1]){
   for(let j=-Math.max(w,d)/2+.7;j<Math.max(w,d)/2-.38;j+=.85+r()*.72){
    const px=x+(alongX?j:side*(w/2-.34)),pz=z+(alongX?side*(d/2-.33):j)
    const h=.28+.21*r()
    for(let a of [-.36,.36])item(plane,border,px,.735+h*.5,pz,h*3,h,1,0xffffff,
     (alongX?0:PI/2)+a+.18*r(),.18*side,0,false)
   }
  }
 }
 return {tree,bed,hedge}
}
