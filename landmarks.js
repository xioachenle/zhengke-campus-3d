// East campus landmarks, based on the exterior views in the school's 720 tour.
// The small repeated details share meshes and texture maps. Local random numbers
// keep the campus planting seed independent from these materials.
export function landmarks({T,scene,box,item,base,cylinder,block,panel,canvas,material,textMap,floor,plots,bush}){
  const pi=Math.PI, tau=pi*2
  let seed=9127
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const shade=0x344956,pearl=0xe9e5db,pale=0xfbfbf3
  const ring=new T.CylinderGeometry(1,1,1,60)
  const rect=new T.PlaneGeometry()
  const small=new T.IcosahedronGeometry(1,0)
  const thin=(x,y,z,w,h,d,color,rot=0)=>box(x,y,z,w,h,d,color,base,rot,false)
  const relief=(mesh,m,x,y,z,w,h,d,color,rot=0)=>item(mesh,m,x,y,z,w,h,d,color,rot,0,0,false)
  function gradient(g,y1,y2,colors){
    const a=g.createLinearGradient(0,y1,0,y2)
    colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color))
    return a
  }
  const stone=material(canvas(512,256,(g,w,h)=>{
    g.fillStyle='#f9f7f3';g.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=16){
      g.fillStyle='rgba(64,54,42,'+random()*.042+')';g.fillRect(x,y,32,16)
      g.fillStyle='#59503b19';g.fillRect(x,y,.5,16);g.fillRect(x,y,32,.5)
    }
  }))
  const glass=material(canvas(512,512,(g,w,h)=>{
    g.fillStyle=gradient(g,0,h,['#41678b','#77b9e7','#4482ac','#1b5486','#1c3857']);g.fillRect(0,0,w,h)
    for(let i=0;i<46;i++){
      const x=random()*w,y=370+random()*140
      g.fillStyle='#0e2c3f47';g.fillRect(x,y,random()*62,h-y)
    }
    for(let i=0;i<5;i++)for(let j=0;j<9;j++){
      const x=i*w/5,y=j*h/9
      g.fillStyle='rgba(24,39,58,'+random()*.24+')';g.fillRect(x,y,w/5,h/9)
      g.fillStyle='#203947b0';g.fillRect(x,y,2,h/9);g.fillRect(x,y,w/5,2)
      g.fillStyle='#bcd3de88';g.fillRect(x+2,y,1,h/9)
    }
  }))
  const glazing=material(canvas(256,512,(g,w,h)=>{
    g.fillStyle=gradient(g,0,h,['#3f5760','#95b6c6','#476a80','#23445a']);g.fillRect(0,0,w,h)
    for(let y of [0,30,64,92,124,252,378,h-8]){
      g.fillStyle='#223443';g.fillRect(0,y,w,8)
      g.fillStyle='#b8cad2';g.fillRect(0,y+6,w,2)
    }
    for(let x of [0,122,w-8]){g.fillStyle='#203444';g.fillRect(x,0,8,h)}
    g.fillStyle='#6fbfe1';g.fillRect(0,411,w,7)
    for(let x of [111,137]){g.fillStyle='#b1b8be';g.fillRect(x,405,4,57)}
  }))
  const masonry=material(canvas(768,512,(g,w,h)=>{
    g.fillStyle='#be6548';g.fillRect(0,0,w,h)
    for(let i=0;i<32;i++)for(let j=0;j<64;j++){
      const x=i*24,y=j*8
      g.fillStyle='rgba(98,37,24,'+(.03+random()*.13)+')';g.fillRect(x,y,23,7)
      g.fillStyle='#ffdbc22e';g.fillRect(x,y,24,.55)
    }
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const x=i*96+19,y=j*128+17
      g.fillStyle='#702e22';g.fillRect(x-4,y-4,65,93)
      g.fillStyle=gradient(g,y,y+85,['#223a50','#567e98','#345e7b']);g.fillRect(x,y,57,85)
      g.fillStyle='#b6bdba';g.fillRect(x+28,y,2,85);g.fillRect(x,y+23,57,2)
      g.fillStyle='#dad3c9';g.fillRect(x-4,y+84,65,4)
      g.fillStyle='#562c2866';g.fillRect(x-4,y+88,65,4)
    }
  }))
  glass.userData.windows=[5,9]
  glazing.userData.windows=[1,1]
  masonry.userData.windows=[8,4]
  function walltex(x,y,z,w,h,mat,color=0xffffff,rot=0){relief(rect,mat,x,y,z,w,h,1,color,rot)}
  function hedgerow(x,z,w,d,y=0){
    box(x,y+.2,z,w,.38,d,0x85887c)
    box(x,y+.66,z,w-.13,.71,d-.11,0x37642f)
    for(let i=0;i<Math.ceil(w);i++){
      relief(small,base,x-w*.5+.53+i,y+.96,z,.74,.22+.17*random(),d*.56,0x568636,random())
    }
  }
  function stairs(x,zFront,n,w,rise,tread){
    for(let i=0;i<n;i++){
      const y=(i+1)*rise,z=zFront-(i+.5)*tread
      box(x,y/2,z,w,y,tread+.004,0x7f8486)
      thin(x,y+.015,z,w+.025,.032,tread+.018,0xc5c7c4)
    }
    block(x,zFront-n*tread*.5,w,n*tread)
  }
  function conifer(x,z,h){
    block(x,z,.54,.54)
    item(cylinder,base,x,h*.41,z,.15,h*.82,.15,0x594736)
    for(let i=0;i<7;i++){
      const r=h*(.236-.027*i)
      for(let j=0;j<2;j++){
        relief(small,base,x,h*(.32+.093*i)+j*.26,z,r,h*.143,r,0x22604b+i*0x050603,i+j*.85)
      }
    }
  }
  function laboratory(){
    const x=151,z=-17,w=94,d=23
    plots.push([x,z,w,d,'实验中心'])
    block(x,z,w,d)
    floor(x,12.8,110,34,.052,'tile')
    box(x,12,z,w,24,d,pearl,stone)
    walltex(x,11.9,-28.56,93.5,22.85,masonry,0xffede5,pi)
    box(x,24.48,z,97,.89,25.8,0xf3f0e9)
    box(x,24.98,z,97.18,.14,26.03,0xbdc5c9)
    // Two six-storey wings, with white pilasters and a continuous upper clerestory.
    for(let s of [-1,1]){
      const side=x+s*32
      walltex(x+s*47.03,11.9,z,22.75,23,masonry,0xffffff,s*pi/2)
      box(side,11.8,-5.25,29,23.6,.55,0xb96a56,stone)
      for(let col=0;col<5;col++){
        const xx=x+s*(20.4+5.55*col)
        for(let j=0;j<5;j++){
          const y=2.18+4.03*j
          const clr=0xb6cadd+j*0x050300
          walltex(xx,y,-4.81,4.54,2.42,glazing,clr)
          thin(xx,y-1.27,-4.78,4.94,.18,.56,0xf5efde)
          thin(xx,y,-4.72,.085,2.45,.11,0xe4e7de)
        }
        box(xx,21.97,-4.93,5.42,1.79,.38,0x63869a,glass)
        box(xx,23.27,-4.86,5.52,.55,.75,pale)
        if(col%2===0)box(xx+s*2.67,12.7,-4.56,.58,22.12,.94,pale)
        if(col===1||col===3){
          for(let j=0;j<4;j++){
            const acX=xx+s*2.55,acY=5.21+j*4.03
            thin(acX,acY,-4.35,1,.67,.53,0xe6e3d7)
            item(cylinder,base,acX,acY,-4.057,.237,.066,.237,0x909899,0,pi/2,0,false)
          }
        }
      }
      box(x+s*44.83,12.6,-4.65,4.63,17,.96,0x9ad5ff,glass)
      box(side,20.36,-4.61,29.4,.58,1.05,pale)
      box(x+s*17,13.2,-4.34,.79,21.33,1.58,pearl)
      box(x+s*11.8,25.2,-9,7.8,3.94,7.5,0xbc6252,stone)
      box(x+s*11.8,27.2,-9,8.02,.28,7.7,0xc7c7bd)
      // Deep blue stair towers framed with red stone.
      box(x+s*11.6,13.94,-4.12,9.43,19.83,3.51,0xac5248,stone)
      box(x+s*9.1,13.94,-3.9,5.03,19.52,3.75,0x7eb8ff,glass)
      for(let j=0;j<6;j++)thin(x+s*11.52,5.1+j*3.56,-1.95,9.63,.14,.26,0xc2c1bf)
      box(x+s*15.88,7.23,-2.36,.61,14.46,5.64,pearl)
      box(x+s*13.3,2.61,-4.16,8.2,5.19,2.88,0xc0b4a1,stone)
      walltex(x+s*12.4,1.85,-2.68,5.72,3.7,glazing)
      box(x+s*12.73,5.14,-3.41,9.1,.38,6.1,pearl)
      box(x+s*4.89,13.81,-3.18,1.37,20.52,3.3,pearl,stone)
      for(let j=0;j<16;j++){
        const yy=.335*(j+1),zz=8.8-j*.49
        thin(x+s*5.95,yy*.5,zz,2.28,yy,.5,0xc6bdaf)
        thin(x+s*5.95,yy+.01,zz,1.64,.28,.55,0xb6aa30)
        if(j%2===0)relief(bush,base,x+s*5.96,yy+.19,zz,.85,.27,.58,0xc3c440)
      }
      block(x+s*5.97,4.98,2.35,8.13)
      box(x+s*5.95,5.05,-1.6,2.4,1,5.6,0xcfb8a0)
      item(cylinder,base,x+s*7.86,.37,9.35,.66,.73,.66,0xb35338)
      item(bush,base,x+s*7.86,1.33,9.35,1.08,.86,1.08,0x587132)
      block(x+s*7.86,9.35,1.35,1.35)
      hedgerow(x+s*33.5,3.9,26.8,1.7)
      for(let i=0;i<5;i++)conifer(x+s*(21.5+5.85*i),1.14,10+random()*5)
    }
    box(x,12.76,-4.88,14.34,18.45,2.41,0x8fbaff,glass)
    box(x,14.89,-3.27,6.26,10.6,.94,0xa95143,stone)
    panel(textMap('实验中心',true,'',true),x,14.78,-2.747,2.25,10.1)
    box(x,22.46,-3.9,13.74,3.14,3.13,0xbfb19d)
    item(ring,base,x,22.51,-2.29,3.85,.23,1.58,pale,0,pi/2)
    box(x,2.62,-1.97,10.27,5.23,6.26,0xb2aaa3)
    walltex(x,6.51,-3.58,7.9,3.46,glazing)
    box(x,8.26,-3.07,8.35,.92,1.1,0x302c2a)
    panel(textMap('郑州科技学院实验中心',false,'#ff5948'),x,8.26,-2.489,7.6,.73)
    stairs(x,9.03,16,9.72,.325,.506)
    block(x,-1.79,31.9,6)
  }

  function concertHall(){
    const x=-122,z=-8
    plots.push([x,z,36,36,'音乐厅'])
    floor(-162,10,140,43,.053,'tile')
    // Join each curved step to the flat landing of the left foyer. Only
    // exposed tread and riser surfaces are drawn, with a single draw call.
    const positions=[],indices=[],colors=[]
    function edge(radius,y){
      const pts=[[-43.5,y,radius-5]]
      const first=-Math.acos(1-5/radius)
      for(let i=0;i<=52;i++){
        let a=first+(pi*1.5-.59-first)*i/52
        pts.push([radius*Math.sin(a),y,radius*Math.cos(a)])
      }
      pts.push([-43.5,y,pts.at(-1)[2]])
      return pts
    }
    function strip(r0,r1,y0,y1,shade){
      const a=edge(r0,y0),b=edge(r1,y1),c=new T.Color(shade)
      for(let i=0;i<a.length;i++){
        const j=positions.length/3
        positions.push(...a[i],...b[i]);colors.push(c.r,c.g,c.b,c.r,c.g,c.b)
        if(i)indices.push(j-2,j,j+1,j-2,j+1,j-1)
      }
    }
    function stairR(i){return i===21?15.4:30-i*.38-Math.floor(i/7)*1.33}
    for(let i=0;i<21;i++){
      const y=.193*i,r=stairR(i)
      strip(r,r,y,y+.158,0x808889)
      strip(r,r,y+.158,y+.193,0xc6c9c5)
      strip(r,stairR(i+1),y+.193,y+.193,0xcacbc6)
      if(i<19){
        const dz=r-stairR(i+1)
        thin(x-43.49,(y+.193)/2,z+r-5-dz/2,.08,y+.193,dz,0x858585)
      }
    }
    const stairsGeo=new T.BufferGeometry()
    stairsGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    stairsGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    stairsGeo.setIndex(indices);stairsGeo.computeVertexNormals()
    const stairObject=new T.Mesh(stairsGeo,new T.MeshLambertMaterial({vertexColors:true}))
    stairObject.position.set(x,0,z);stairObject.receiveShadow=true;scene.add(stairObject)
    for(let j=-7;j<=7;j++){
      const w=4,depth=Math.sqrt(900-(Math.abs(j*w)-1.18)**2)
      block(x+j*w,z,w,depth*2)
    }
    item(ring,stone,x,9.71,z,17.72,11.3,17.72,0xefece2)
    item(ring,stone,x,16.51,z-.82,16.46,2.38,16.46,0xb76b53)
    item(ring,base,x,17.74,z-.82,16.51,.14,16.51,0xc7b3a6)
    item(ring,stone,x,9.68,z-7,17.4,13.59,17.4,0xb46c56)
    // Paired blue-green entrance bays face East, set flush with the curve.
    for(let i=-6;i<=6;i++){
      for(let direction of [-1,1]){
        let a=i*.446+direction*.046,tx=x+Math.sin(a)*17.74,tz=z+Math.cos(a)*17.74
        if(Math.abs(a)>1.84)continue
        walltex(tx,7.88,tz,1.44,7.63,glazing,0xeceff5,a)
        const dx=Math.cos(a),dz=-Math.sin(a)
        for(let t of [-.75,.75])thin(tx+t*dx,7.92,tz+t*dz,.066,7.72,.13,shade,a)
        for(let j=0;j<4;j++)thin(tx,11.61-j*.37,tz,1.49,.073,.16,0xabb6b5,a)
      }
    }
    for(let i=-1;i<=1;i++){
      let a=i*.227
      panel(textMap('音乐厅'[i+1],false,'',true),x+Math.sin(a)*17.84,13.52,z+Math.cos(a)*17.84,2.89,2.69,a)
    }
    // The left foyer links the round hall to the red brick wings.
    box(-148.7,7.24,-6,31.7,14.48,22.3,0xeeeae2,stone)
    box(-148.7,14.57,-6,31.93,.19,22.37,pale)
    for(let j=0;j<8;j++){
      const xx=-158.55+2.2*j
      walltex(xx,8.01,5.22,2.12,7.89,glazing)
      thin(xx-1.08,8.01,5.29,.1,7.93,.19,shade)
    }
    box(-150.86,8.52,5.42,.48,7.59,.38,0x8b4940)
    box(-153,2,3.67,25,4,2.82,0x9b9994)
    block(-151,0,31,34)
    // Main red-clad arts centre and its inset glazed service hall.
    const volumes=[
      [-211.5,-12.8,31.4,53.5,19.82],[-164,-11.9,23.2,26,16.22],
      [-185.8,-6.3,20.6,22.23,15.34],[-172.7,-25,26,20.5,18.8]
    ]
    for(let [cx,cz,w,d,h] of volumes){
      box(cx,h/2,cz,w,h,d,0xba674d,stone)
      const front=cz+d*.5
      walltex(cx,h/2,front+.015,w-.65,h-.66,masonry)
      walltex(cx,h/2,cz-d/2-.02,w-.44,h-.71,masonry,0xffffff,pi)
      if(cx===-211.5){
        for(let s of [-1,1]){
          walltex(cx-w/2-.025,h/2,cz+s*13,25.58,h-.71,masonry,0xffffff,-pi/2)
        }
        box(cx,17.55,front+.1,w,.49,.59,pale)
        box(cx-9.3,11.19,front+.09,3.04,15.7,.32,0xb15c47,stone)
        panel(textMap('艺术中心',true,'',true),cx-9.3,11.79,front+.28,1.74,8.6)
      }
      box(cx,h+.16,cz,w+.25,.35,d+.25,0xd7d4c9)
      block(cx,cz,w,d)
      plots.push([cx,cz,w,d,cx===-211.5?'艺术中心':''])
    }
    box(-185.55,8.3,7.1,19.81,16.6,6.34,0x9abfe8,glass)
    box(-185.55,5.2,10.66,20.84,.72,4.37,pearl)
    for(let i=-3;i<=3;i++)
      box(-185.55+3.25*i,2.63,12.34,.52,5.26,.52,pearl)
    for(let j=-3;j<=3;j++)walltex(-185.55+j*2.66,2.32,10.33,2.58,4.62,glazing)
    block(-185.55,8,20.87,9.5)
    panel(textMap('一站式服务大厅',false,'#823429'),-185.55,5.19,12.9,8.34,.65)
    hedgerow(-211,18.1,25,2.17)
    for(let j=0;j<4;j++)conifer(-214+j*5.36,16,4.8+random())
    // Roof plant, skylights and screening walls visible in the fly-through.
    for(let [cx,y,cz,w] of [[151,25.07,-17,85],[-211.5,20.2,-12,27],[-164,16.6,-12,17]]){
      for(let j=0;j<Math.floor(w/8.5);j++){
        const xx=cx-w*.45+4.3+j*8
        box(xx,y+.28,cz,6.6,.6,6.59,0x627687)
        for(let k=-2;k<=2;k++)thin(xx,y+.6,cz+k*1.51,6.66,.12,.12,0xdedbd0)
      }
    }
  }

  function pool(){
    const x=-115,z=68
    const clock={value:0},night={value:0}
    block(x,z,48,36)
    plots.push([x,z,48,36,'音乐厅喷泉','pond'])
    floor(x,z,55,43,.039,'tile')
    const water=new T.Mesh(rect,new T.ShaderMaterial({
      uniforms:{clock,night},
      vertexShader:`
        varying vec2 v;
        varying float elevation;
        void main(){
          v=(uv-.5)*vec2(48.,36.);
          vec4 wp=modelMatrix*vec4(position,1.);
          elevation=abs(normalize(cameraPosition-wp.xyz).y);
          gl_Position=projectionMatrix*viewMatrix*wp;
        }`,
      fragmentShader:`
        varying vec2 v;
        varying float elevation;
        uniform float clock,night;
        void main(){
          float t=clock*.9,d=length(v),r=sin(9.*d-6.*t)*exp(-.24*abs(d-3.5));
          float wave=.55*sin(v.y*12.+sin(v.x*2.+t)-t)+.45*sin(7.*v.y+v.x*2.+sin(6.*v.x-2.*t))+.25*r;
          vec3 c=mix(vec3(.065,.27,.24),vec3(.54,.82,.89),pow(max(0.,1.-elevation),2.9));
          float rim=min(24.-abs(v.x),18.-abs(v.y));
          c=c*(.78+.15*wave-.4*exp(-rim))+.44*smoothstep(.81,1.22,wave)+.45*exp(-abs(d-3.4)*2.);
          vec3 evening=c*vec3(.15,.22,.36)+vec3(.022,.065,.134);
          float shine=sin(v.x*1.48+wave*.55)+cos(v.x*2.73+wave*.86);
          evening+=vec3(1.,.65,.32)*smoothstep(1.44,2.1,shine)*(.22+.35*wave);
          gl_FragColor=vec4(mix(c,evening,night),1.);
        }`
    }))
    water.position.set(x,.136,z);water.scale.set(48,36,1);water.rotation.x=-pi*.5
    scene.add(water)
    // Ballistic spray. One point buffer, no per-frame allocations or draw per jet.
    const data=[]
    for(let j=0;j<21;j++)for(let i=0;i<79;i++){
      data.push(j*tau/21+(random()-.5)*.045,j%3===0?12.85+random():8.2+random()*1.95,
        j%3===0?.44+random()*.33:1.6+random()*.25,(i+random())/79)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('spray',new T.Float32BufferAttribute(data,4))
    geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(data.length/4*3),3))
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,4,0),8.2)
    const jets=new T.Points(geo,new T.ShaderMaterial({
      uniforms:{clock},transparent:true,depthWrite:false,
      vertexShader:`
        attribute vec4 spray;
        uniform float clock;
        void main(){
          float phase=fract(spray.w+clock*4.905/spray.y);
          float t=phase*spray.y/4.905;
          float radius=.33+t*spray.z;
          vec3 p=vec3(radius*sin(spray.x),t*(spray.y-4.905*t),radius*cos(spray.x));
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_PointSize=clamp((90.+125.*phase)/(-mv.z),1.,15.);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        void main(){
          float fade=1.-smoothstep(.06,.5,length(gl_PointCoord-.5));
          gl_FragColor=vec4(.92,.995,1.,.67*fade);
        }`
    }))
    jets.position.set(x,.16,z);scene.add(jets)
    for(let s of [-1,1]){
      box(x+s*23.74,.28,z,.64,.55,36.34,0x989d98)
      box(x,.28,z+s*17.75,47.44,.55,.67,0x989d98)
      for(let j=-5;j<=5;j++)thin(x+j*4.52,.62,z+s*18.24,.18,1.13,.18,0x543b2a)
      thin(x,.92,z+s*18.24,45.25,.096,.096,0x413631)
      for(let j=-4;j<=4;j++)thin(x+s*24.28,.62,z+j*4.07,.18,1.13,.18,0x543b2a)
      thin(x+s*24.28,.92,z,.096,.096,32.55,0x413631)
      for(let j=-2;j<=2;j++){
        const cx=x+s*26.8,cz=z+j*8.1
        block(cx,cz,.85,.85)
        item(cylinder,base,cx,3.42,cz,.29,6.81,.29,0x654836)
        for(let i=0;i<10;i++){
          const r=i*tau/10,R=2.2+random()*.67
          relief(bush,base,cx+Math.cos(r)*R,5.94+random(),cz+Math.sin(r)*R,.97,2.66,.98,0x6d9537,r)
        }
        relief(bush,base,cx,7.6,cz,3.12,2.2,3.12,0x668e3a)
      }
    }
    waterfront()
    return (time,px,pz,dark)=>{
      clock.value=time
      night.value=Number(dark)||0
      jets.visible=!Number.isFinite(px)||Math.hypot(px-x,pz-z)<205
    }
  }
  // Timber shelter and sculpture in the school's photo series 遇见春天.
  function waterfront(){
    const wood=0x85462b,steel=0x454447
    floor(-115,92,55,11,.046,'tile')
    for(let i=0;i<43;i++)thin(-137+i*.35,.048,47.86,.342,.066,4.12,i%3===0?0xc19265:0xa97b59)
    for(const a of [-136.8,-130.1,-122.7]){
      for(const b of [46.1,49.5]){
        box(a,1.77,b,.14,3.45,.15,steel)
        block(a,b,.21,.21)
      }
      box(a,3.43,47.8,.22,.18,3.73,steel)
    }
    for(let side of [46.1,49.5])box(-129.75,3.43,side,14.59,.21,.17,steel)
    for(let i=0;i<38;i++){
      const a=-137+i*.39
      box(a,3.6,47.8,.115,.22,3.92,wood)
      if(i%18<7)box(a,1.81,49.42,.135,3.49,.26,wood)
    }
    for(let a of [-135.8,-128.8,-123.8]){
      box(a,.59,48.76,2.45,.14,.59,wood)
      for(let k of [-1,1])box(a+k*1.09,.33,48.76,.14,.59,.58,wood)
      block(a,48.76,2.45,.6)
    }
    for(let i=0;i<60;i++)thin(-126+i*.36,.056,88.35,.351,.08,3.27,i%2?0xad815f:0x9e7252)
    box(-115,.206,88.2,9.24,.32,.68,0xfdfaf1)
    block(-115,88.2,9.24,.7)
    const book=canvas(512,384,g=>{
      g.lineWidth=12;g.fillStyle='#fffef6';g.strokeStyle='#143675'
      g.beginPath();g.moveTo(12,24);g.bezierCurveTo(78,45,160,-20,256,43)
      g.bezierCurveTo(357,-20,412,39,500,24);g.lineTo(500,359)
      g.bezierCurveTo(405,320,360,321,256,371);g.bezierCurveTo(185,330,83,312,12,359)
      g.closePath();g.fill();g.stroke()
      g.fillStyle='#173d7a';g.textAlign='center';g.font='bold 58px KaiTi,serif'
      g.fillText('博学笃行',231,218);g.fillText('明德至善',285,287)
      g.lineWidth=5;g.beginPath();g.arc(256,111,49,0,tau);g.stroke()
      g.font='bold 35px Georgia';g.fillText('ZIT',256,124)
    })
    const label=(tex,a,y,w,h)=>{
      const m=material(tex);m.alphaTest=.39;m.side=T.DoubleSide
      for(let i=0;i<6;i++)relief(rect,m,a,y,88.11+i*.035,w,h,1,i===5?0xffffff:0xcac9c4)
    }
    label(book,-118.12,1.21,2.32,1.76)
    box(-116.55,1.26,88.21,.28,1.8,.25,0xfffef9)
    const heart=new T.Shape()
    heart.moveTo(0,.65);heart.bezierCurveTo(-.52,1.39,-1.7,.47,0,-.86)
    heart.bezierCurveTo(1.7,.47,.52,1.39,0,.65)
    const mesh=new T.Mesh(new T.ExtrudeGeometry(heart,{depth:.23,bevelSegments:3,bevelSize:.046,bevelThickness:.05}),
      new T.MeshLambertMaterial({color:0xf12c21,emissive:0x480700}))
    mesh.position.set(-115.29,1.21,88.06);mesh.castShadow=true;scene.add(mesh)
    label(textMap('郑科'),-112.55,1.36,3.98,2.18)
    for(const s of [-1,1]){
      const a=-115+s*8.4
      box(a,.3,88.2,4,.52,.88,0xaeaaa1)
      for(let j=-3;j<=3;j++)item(bush,base,a+j*.55,.69,88.2,.48,.44,.5,0x749043)
      block(a,88.2,4,.9)
    }
  }
  laboratory()
  concertHall()
  return pool()
}

