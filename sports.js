// North sports complex. The roller track, seven courts and vaulted hall
// follow the public 720yun tour. Widths are fitted to the playable street grid.
export function sports({T,scene,box,item,base,cylinder,block,panel,canvas,material,textMap,floor,plots}){
  const pi=Math.PI, quad=new T.PlaneGeometry()
  const pad=(x,z,w,d,map)=>{
    const ground=new T.Mesh(quad,material(map))
    ground.position.set(x,.086,z)
    ground.scale.set(w,d,1)
    ground.rotation.x=-pi*.5
    ground.receiveShadow=true
    scene.add(ground)
    return ground
  }
  const metal=0x455968, white=0xf2f3ec, meshGreen=0x19594d
  floor(283,-122.5,122,101,.048,'tile',14)

  // The blue asphalt oval has a continuous terracotta measuring line and
  // alternating red / blue protective boards outside the two return bends.
  const rinkX=286, rinkZ=-149, radius=17, run=33
  const rink=canvas(1536,544,(g,w,h)=>{
    g.scale(w/100,h/34)
    const oval=margin=>{
      g.beginPath()
      g.roundRect(margin,margin,100-2*margin,34-2*margin,radius-margin)
    }
    g.clearRect(0,0,100,34)
    oval(0)
    g.fillStyle='#339de0'
    g.fill()
    oval(5.2)
    g.fillStyle='#4a99d1'
    g.fill()
    // Subtle joint lines between strips of blue coating.
    g.save()
    oval(0);g.clip()
    g.fillStyle='#194b651c'
    for(let z=1;z<34;z+=2.8)g.fillRect(0,z,100,.06)
    for(let x=10;x<98;x+=20)g.fillRect(x,0,.05,34)
    g.restore()
    g.strokeStyle='#eff5ec'
    g.lineWidth=.14
    for(const r of [.36,4.98,5.42]){oval(r);g.stroke()}
    g.strokeStyle='#ef9f6e'
    g.lineWidth=.27
    oval(5.2);g.stroke()
    g.strokeStyle='#f8fbffce'
    g.lineWidth=.08
    g.beginPath()
    for(let j=17;j<=83;j+=.5){
      for(const y of [5.2,28.8]){g.moveTo(j,y-.14);g.lineTo(j,y+.14)}
    }
    g.stroke()
    g.fillStyle='#fffef3'
    g.fillRect(75,.34,.17,4.7)
    g.fillRect(25,28.96,.17,4.7)
  })
  pad(rinkX,rinkZ,100,34,rink).material.alphaTest=.47
  plots.push([rinkX,rinkZ,100,34,'轮滑场','court'])

  const rail=(x1,z1,x2,z2,n)=>{
    const dx=x2-x1,dz=z2-z1, length=Math.hypot(dx,dz)
    const x=(x1+x2)*.5,z=(z1+z2)*.5, angle=-Math.atan2(dz,dx)
    box(x,.565,z,length+.06,.98,.105,n%2?0x962033:0x17458e,base,angle,false)
    box(x,1.09,z,length+.08,.062,.13,white,base,angle,false)
    box(x1,.6,z1,.088,1.09,.13,metal,base,angle,false)
    // Bend segments are approximated by short axis-aligned colliders.
    const k=dx&&dz?2:1
    for(let j=0;j<k;j++)block(x1+dx*(j+.5)/k,z1+dz*(j+.5)/k,Math.abs(dx/k)+.1,Math.abs(dz/k)+.1)
  }
  for(const side of [-1,1]){
    for(let i=0;i<16;i++){
      const a=i*pi/16-pi/2,b=a+pi/16,c=rinkX+run*side
      rail(c+side*radius*Math.cos(a),rinkZ+radius*Math.sin(a),
           c+side*radius*Math.cos(b),rinkZ+radius*Math.sin(b),i)
    }
    for(let j=0;j<16;j++){
      // Leave two clear pedestrian entries on the court side, one at the back.
      if(side===1&&(j===3||j===12)||side===-1&&j===7)continue
      const x=rinkX-run+j*run/8, z=rinkZ+side*radius
      rail(x,z,x+run/8,z,j)
    }
    for(const x of [249,268,286,304,323]){
      const z=rinkZ+side*19
      item(cylinder,base,x,4.37,z,.095,8.65,.095,white)
      box(x,8.68,z,2.8,.112,.135,white)
      box(x,3.96,z,.12,1.67,1.23,0x369aca,base,0,false)
      box(x,4.75,z,.14,.11,1.28,white,base,0,false)
      for(const a of [-1.04,-.34,.34,1.04]){
        box(x+a,8.98,z,.59,.48,.17,metal)
        box(x+a,8.98,z-side*.09,.51,.38,.026,white,base,0,false)
      }
      block(x,z,.24,.24)
    }
    for(const x of [261,277,295,311]){
      const z=rinkZ+side*21.5
      for(const a of [-1,1])box(x+a,.33,z,.082,.52,.49,metal)
      for(let j=0;j<3;j++)box(x,.62,z+(j-1)*.18,2.84,.078,.154,0xa9784f)
      block(x,z,2.84,.58)
    }
  }
  // Glazed pavilions beyond the turn.
  for(const sign of [-1,1]){
    const z=rinkZ+10.7*sign,x=230.8
    box(x,3.86,z,9.9,7.62,14.7,0x9c6b60)
    box(x,7.67,z,10.15,.23,15.05,0xbec4ca)
    box(x+5.02,5.21,z,.29,4.65,14.9,0x1c5379)
    for(let j=0;j<=10;j++)box(x+5.21,5.16,z-7.4+1.48*j,.13,4.8,.068,0x284454)
    for(let y of [3,5.18,7.53])box(x+5.22,y,z,.09,.103,14.9,0x294155)
    box(x+4.99,1.45,z,.225,2.8,4.5,0x394b57)
    block(x,z,10.5,14.9)
    plots.push([x,z,10.5,14.9,''])
  }

  // Share one repeating screen material across all perimeter fences and nets.
  // Mipmapped transparency keeps subpixel wire visible at a distance.
  const grid=canvas(96,96,g=>{
    g.strokeStyle='white';g.lineWidth=1.25
    g.beginPath()
    for(let i=0;i<=96;i+=8){
      g.moveTo(i,0);g.lineTo(i,96);g.moveTo(0,i);g.lineTo(96,i)
    }
    g.stroke()
  })
  grid.wrapS=grid.wrapT=T.RepeatWrapping
  grid.repeat.set(4,3)
  grid.anisotropy=1
  const wire=new T.MeshBasicMaterial({map:grid,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  function fence(x,z,length,alongX){
    const n=Math.round(length/4), size=length/n, angle=alongX?0:pi/2
    const at=d=>[x+(alongX?d:0),z+(alongX?0:d)]
    for(let i=0;i<=n;i++){
      const [a,b]=at(i*size)
      box(a,1.75,b,.083,3.5,.083,meshGreen)
      if(i===n)break
      const [cx,cz]=at((i+.5)*size)
      item(quad,wire,cx,2.3,cz,size,2.29,1,meshGreen,angle,0,0,false)
    }
    const [a,b]=at(length/2)
    box(a,3.45,b,length,.076,.08,meshGreen,base,angle,false)
    box(a,.65,b,length,1.12,.066,0x19667a,base,angle,false)
    block(a,b,alongX?length:.09,alongX?.09:length)
  }

  const tennisX=268,tennisZ=-98
  const lines=canvas(1152,768,(g,w,h)=>{
    g.scale(w/72,h/48)
    g.fillStyle='#6ea77d';g.fillRect(0,0,72,48)
    for(const [x,count] of [[18,4],[54,3]])for(let i=0;i<count;i++){
      const z=48/count*(i+.5)
      g.fillStyle='#5086bd'
      g.fillRect(x-11.89,z-5.48,23.78,10.96)
      g.lineWidth=.09;g.strokeStyle='#fbfff8'
      g.strokeRect(x-11.89,z-5.48,23.78,10.96)
      g.strokeRect(x-11.89,z-4.11,23.78,8.22)
      g.strokeRect(x-6.4,z-4.11,12.8,8.22)
      g.fillStyle='#fbfff8';g.fillRect(x-6.4,z-.045,12.8,.09)
    }
  })
  pad(tennisX,tennisZ,72,48,lines)
  plots.push([tennisX,tennisZ,72,48,'网球场','court'])
  for(const x of [232,268,304])fence(x,-119,42,false)
  for(const z of [-122,-74]){
    fence(232,z,33,true);fence(271,z,33,true)
  }
  for(const [x,count] of [[250,4],[286,3]])for(let i=0;i<count;i++){
    const z=-122+48/count*(i+.5)
    for(const s of [-1,1])box(x,.638,z+s*5.86,.088,1.115,.088,0x354748)
    box(x,1.12,z,.082,.077,11.72,0xfffdf5)
    for(let j=-1;j<=1;j++)item(quad,wire,x,.605,z+j*3.9,3.9,1.02,1,0x193f40,pi*.5,0,0,false)
    block(x,z,.09,11.72)
    if(i&&count===3)fence(x-14,z-8,28,true)
  }
  box(268,1.87,-98,.14,3.71,7.4,0x133c77)
  panel(textMap('郑州科技学院网球训练基地'),268.095,2,-98,6.95,.69,pi*.5)

  // White tensile hall. Profile and repeating fabric seams run across the
  // short span. End caps share the arch curve rather than filling a box.
  const hallX=325,hallZ=-98,spring=4.54,half=16, rise=9.5
  const shape=new T.Shape()
  shape.moveTo(-half,0)
  for(let i=0;i<=24;i++){
    const t=i*pi/24
    shape.lineTo(-half*Math.cos(t),spring+rise*Math.sin(t))
  }
  shape.lineTo(half,0);shape.closePath()
  const shell=new T.ExtrudeGeometry(shape,{depth:48,bevelEnabled:false})
  const uv=shell.attributes.uv
  // Use distance along the hall for the ribs, then continue over both ends.
  const cover=canvas(128,64,(g,w,h)=>{
    const ramp=g.createLinearGradient(0,0,w,0)
    for(const [n,c] of [[0,'#b7c2c7'],[.02,'#e3ebee'],[.5,'#fffffd'],[.98,'#e6edf0'],[1,'#a8b6bc']])ramp.addColorStop(n,c)
    g.fillStyle=ramp;g.fillRect(0,0,w,h)
  })
  for(let i=0;i<uv.count;i++){
    const pos=shell.attributes.position
    const span=Math.abs(shell.attributes.normal.getZ(i))>.95?pos.getX(i)+1.5:pos.getZ(i)
    uv.setXY(i,span/3,.5)
  }
  cover.wrapS=T.RepeatWrapping
  const hall=new T.Mesh(shell,material(cover))
  hall.position.set(hallX,0,hallZ-24)
  hall.castShadow=hall.receiveShadow=true
  scene.add(hall)
  block(hallX,hallZ,32.1,48.1)
  plots.push([hallX,hallZ,32,48,'室内网球馆'])
  for(const s of [-1,1]){
    const x=hallX+half*s,z=hallZ+24*s
    box(x,1.12,hallZ,.15,2.13,48.2,0x91a9b6)
    for(let i=0;i<8;i++)box(x,1.31,hallZ-21+i*6,.21,1.55,4.63,0x405669)
    box(hallX,1.54,z,32.1,3.01,.16,0xe2ebeb)
    box(hallX,1.64,z,7.6,3.16,.27,0x285678)
    for(let j=-3;j<=3;j++)box(hallX+j*1.24,1.64,z,.075,3.16,.31,white)
    for(const wing of [-1,1]){
      box(hallX+wing*9.45,1.69,z,8.7,1.67,.23,0x557a8c)
      for(let j=-3;j<=3;j++)box(hallX+wing*9.45+j*1.25,1.69,z,.065,1.69,.26,white)
    }
    box(hallX,3.18,z,9.8,.22,3.48,0x3e728d)
    box(hallX,4.8,z,13.5,2.12,.26,0x17456e)
    panel(textMap('北苑室内网球馆'),hallX,4.8,z+s*.151,11.2,1.5,s===1?0:pi)
  }
}
