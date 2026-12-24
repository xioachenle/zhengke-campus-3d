// The façades and floor plans are based on the university's photo galleries.
// See CAMPUS.md for the photographs, dates and estimated site placements.
export function campusExtras(api){
  const {T,box,item,base,cylinder,block,panel,canvas,material,textMap,plots,tree,hedge,glass,floor,bush}=api
  const pi=Math.PI, ivory=0xeee9dd, brick=0xac523d, rust=0x873e30, metal=0x476071, stone=0xbfb6a5
  const sides=[-1,1], wallPlane=new T.PlaneGeometry(), beam=new T.BoxGeometry()
  const strip=(x,y,z,w,h,d,color=ivory)=>box(x,y,z,w,h,d,color,base,0,false)
  const label=(name,x,y,z,w,h,angle=0,ink='#ffdf91',vertical=false)=>{
    const mesh=panel(textMap(name,vertical,ink),x,y,z,w,h,angle)
    mesh.material.polygonOffset=true
    mesh.material.polygonOffsetFactor=-1
  }
  function plot(name,x,z,w,d){
    block(x,z,w,d); plots.push([x,z,w,d,name])
  }
  // Four bays by three floors. Subdivision keeps the tile and frame scale on
  // the side elevations independent of the length of the residence block.
  function facade(color,balcony=false){
    const tex=canvas(768,576,(g,w,h)=>{
      g.fillStyle=color;g.fillRect(0,0,w,h)
      g.fillStyle='#4f382026'
      for(let i=0;i<w;i+=6)g.fillRect(i,0,1,h)
      for(let j=0;j<h;j+=6)g.fillRect(0,j,w,1)
      for(let j=0;j<3;j++)for(let i=0;i<4;i++){
        const v=(i*7+j*13)%5
        g.save();g.translate(i*192,j*192)
        const a=balcony?22:42,b=192-2*a
        g.fillStyle='#34221c72';g.fillRect(a-3,25,b+6,122)
        const reflection=g.createLinearGradient(0,22,0,144)
        reflection.addColorStop(0,'#25445d')
        reflection.addColorStop(.62,['#94b3bf','#7198ae','#7795af','#a6c1cd','#638196'][v])
        reflection.addColorStop(1,'#405766')
        g.fillStyle=reflection;g.fillRect(a,28,b,113)
        if(v===2){g.fillStyle='#2f3943';g.fillRect(96,62,b/2,79)}
        if(v===1||v===3){
          g.fillStyle=v===1?'#c9b6a7':'#adbec1'
          g.fillRect(a+1,29,19,110)
          g.fillRect(192-a-15,29,14,110)
        }
        g.fillStyle='#e0e2da'
        for(let k=0;k<=2;k++)g.fillRect(a-2+b*k/2,28,4,115)
        for(let y of [28,58,141])g.fillRect(a-2,y,b+4,4)
        g.fillStyle='#26170946';g.fillRect(a-5,146,b+10,6)
        if(balcony){
          g.fillStyle='#31271e68';g.fillRect(0,0,192,192)
          g.fillStyle='#5b5348';g.fillRect(0,103,192,3)
          for(let k=0;k<7;k++){
            g.fillStyle=['#a2a18a','#cac8af','#6a8697','#aea59d'][(v+k+j)%4]
            if((k+v)%3)g.fillRect(14+k*22,105,17,29+(k+v)%9)
          }
        }
        g.restore()
      }
    })
    const mat=material(tex)
    mat.userData.windows=[4,3]
    return mat
  }
  const pale=facade('#eeeae1'), red=facade('#b05b47'), inset=facade('#b79484',true)
  function elevation(x,z,length,h,nx,nz,mat){
    const segments=Math.max(1,Math.round(length/15)), rows=Math.max(1,Math.round(h/10.6))
    const w=length/segments,dy=h/rows
    for(let i=0;i<segments;i++)for(let j=0;j<rows;j++){
      const along=(i+.5)*w-length/2
      item(wallPlane,mat,x+along*nz+nx*.048,(j+.5)*dy,z-along*nx+nz*.048,w,dy,1,0xffffff,Math.atan2(nx,nz),0,0,false)
    }
  }
  function wing(name,x,z,w,d,h,skin=pale,balcony=false){
    plot(name,x,z,w,d)
    box(x,h/2,z,w,h,d,skin===red?brick:ivory)
    for(const s of sides){
      elevation(x,z+s*d/2,w,h,0,s,balcony&&s===1?inset:skin)
      elevation(x+s*w/2,z,d,h,s,0,skin)
      box(x+s*(w/2-.1),h+.46,z,.23,.85,d,ivory)
      box(x,h+.46,z+s*(d/2-.11),w,.85,.23,ivory)
    }
    box(x,h+.08,z,w+.51,.32,d+.51,0xd4cfbf)
    strip(x,.57,z,w+.23,1.12,d+.23,balcony?rust:0xc9af99)
    if(w>18)box(x,h+1.04,z,5.4,1.94,d*.32,0xcac5bb)
  }
  function panes(x,y,z,w,h,n,m,f=1){
    box(x,y,z,w,h,.22,0xffffff,glass())
    for(let i=0;i<=n;i++)strip(x+w*(i/n-.5),y,z+f*.146,.073,h,.086,0x92a5a8)
    for(let j=0;j<=m;j++)strip(x,y+h*(j/m-.5),z+f*.15,w,.079,.093,0xb6bfc1)
  }
  function door(x,z,w=5,f=1){
    box(x,1.73,z,w+.24,3.43,.42,metal)
    panes(x,1.67,z+f*.22,w,3.23,4,1,f)
    strip(x,2.74,z+f*.4,w,.074,.057,0xc5c6c0)
    for(const s of sides)strip(x+s*.18,1.42,z+f*.44,.044,.85,.07,0xf9f6e2)
    for(let k=0;k<3;k++)strip(x,.061+.104*k,z+f*(1.23-.39*k),w+1,.134,.43,stone)
    block(x,z+f*.36,w,.88)
  }

  // Old library courtyard. Its two college wings frame a lower arcade.
  function activities(){
    const x=129
    floor(x,125,74,33,.05,'tile')
    for(const s of sides){
      const cx=x+s*30,name=s>0?'财经学院':'工商管理学院'
      wing(name,cx,125,12,29,17.6)
      const inner=cx-6*s
      box(inner-s*1.34,3.85,125,2.91,.35,29,ivory)
      for(let k=0;k<9;k++){
        const z=111.4+k*3.4
        box(inner-s*2.51,1.91,z,.46,3.82,.46,ivory)
        block(inner-s*2.51,z,.46,.46)
        if(k>2&&k%2)hedge(inner-1.32*s,.52,z,1.3,.96,5.48)
        if(k===3||k===7)for(let level=1;level<=3;level++){
          strip(inner-.35*s,level*3.52+1.51,z,.72,.71,1.01,0xbcbdb6)
          strip(inner-.73*s,level*3.52+1.51,z,.06,.47,.61,0x65737a)
        }
      }
      box(inner-s*2,4.14,115.85,4.23,.88,8.35,ivory)
      label(name,inner-s*4.18,4.15,115.85,6.22,.79,-s*pi/2,'#895420')
      box(inner-s*.12,1.72,115.85,.49,3.34,5.4,metal)
      for(let k=-2;k<=2;k++)strip(inner-s*.39,1.71,115.85+k*1.1,.053,3.3,.057,0xbbc4be)
      block(inner-s*.17,115.85,.62,5.4)
    }
    plot('大学生活动中心',x,135,48,10)
    box(x,4.25,135,48,8.5,10,ivory)
    for(const s of sides){
      panes(x,4.2,135+5.2*s,47.8,7.24,24,2,s)
      for(const y of [.38,3.94,8.24])box(x,y,135+s*6,48.15,.65,2.23,ivory)
    }
    for(let i=-6;i<=6;i++){
      if(i) {
        box(x+3.91*i,4.21,128.08,.43,8.42,.44,ivory)
        block(x+3.91*i,128.08,.44,.44)
      }
    }
    for(const y of [4.56,5.14,7.19])strip(x,y,128.04,47,.082,.12,0x866553)
    box(x,4.13,127.61,15,1.57,1.29,ivory)
    label('大学生活动中心',x,4.13,126.91,12,1.12,pi,'#915426')
    door(x,129.55,6,-1)
    const arch=new T.TorusGeometry(2.68,.42,8,28,pi)
    item(arch,base,x,8.69,128.24,1,1,1.95,ivory)
    box(x,8.59,128.62,8.26,.81,3.94,ivory)
    for(const s of sides){
      hedge(x+s*10,.37,119,8,.66,3,0)
      tree(x+s*10,119,6.6,1,true)
    }
    const plinth=x-5.34
    box(plinth,.86,119,.85,1.71,.83,0x763d2c)
    item(bush,base,plinth,1.97,119,.56,.28,.24,0x474745)
    item(bush,base,plinth,2.37,119,.25,.33,.26,0x484343)
    block(plinth,119,.85,.83)
  }

  // Blue-glazed corner, rounded stair tower, and gridded mechanical entrance.
  function colleges(){
    floor(173,-234,65,52,.051,'tile')
    wing('',173,-258,62,13,17.6)
    wing('机械工程学院',173,-240,36,15,20.7,red)
    for(const s of sides){
      const x=173+s*24
      wing(s<0?'土木建筑工程学院':'电气工程学院',x,-233.5,12,36,17.6)
      if(s<0){
        for(const k of sides){
          item(cylinder,base,x+5.7*k,8.89,-215.45,1.58,17.78,1.58,ivory)
          block(x+5.7*k,-215.45,2.74,2.81)
        }
        panes(x,9,-215.27,9.84,16.6,6,5)
        for(let j=1;j<=4;j++)box(x,3.47*j,-215.09,10,.93,.23,ivory)
        item(cylinder,glass(),x,15.58,-215.44,3.05,4.87,2.21,0xffffff)
        for(let j=-3;j<=3;j++){
          const a=j*.427
          strip(x+3.05*Math.sin(a),15.61,-215.41+2.21*Math.cos(a),.085,4.77,.088,metal)
        }
        label('土木建筑工程学院',x,3.49,-214.93,8.66,.74,0,'#77402b')
      }else{
        item(cylinder,base,x-5.17,8.94,-215.49,1.63,17.86,1.63,ivory)
        block(x-5.17,-215.49,2.96,2.81)
        box(x,9.05,-215.45,9.79,17.61,.66,ivory)
        panes(x+2.55,10.59,-215,6.79,14.68,5,9)
        box(x+5.76,9,-218.96,.69,17.8,7.5,0xffffff,glass())
        for(let j=0;j<=9;j++)strip(x+6.14,3.46+1.56*j,-218.98,.08,.053,7.52,metal)
        box(x+.42,3.95,-214.15,12.5,1.51,3.39,rust)
        label('电气工程学院',x+.42,3.98,-212.39,8.05,1.03)
      }
      door(x,-215.07)
      for(let k=0;k<3;k++){
        tree(173+s*12,-218.6-k*5.87,8.2,k===0?3:1,true)
        hedge(173+s*12,.49,-218.6-k*5.87,3,.87,5)
      }
    }
    panes(173,10.23,-232.31,11.7,20.39,8,6)
    for(let j=1;j<=6;j++){
      box(173,j*3.45,-232.02,12.4,.89,.51,ivory)
      if(j<6)for(let r=0;r<3;r++)strip(173,j*3.45+.61+r*.2,-231.83,12,.065,.1,metal)
    }
    for(const s of sides){
      for(const dx of [3.72,6.17])box(173+s*dx,10.47,-231.94,.53,20.96,.81,ivory)
      strip(173+s*1.87,7.15,-231.75,1.36,6.48,.088,0xb92020)
      hedge(173+s*10,.57,-231.61,5,.97,1.58,1)
    }
    door(173,-231.94,6)
    box(173,3.78,-231.66,7.23,.98,.31,ivory)
    label('机械工程学院',173,3.81,-231.47,6,.8,0,'#865820')
    box(173,2.88,-231.31,6.59,.81,.12,0xb62d25)
    label('质量文化铸魂 课堂教学出彩',173,2.89,-231.21,6.12,.58,0,'#ffffff')
  }


  function refectory(cx,cz,n,name){
    const w=n*21, front=cz+10.5
    plot(name,cx,cz,w,21)
    box(cx,5.69,cz,w,11.38,21,brick)
    box(cx,11.56,cz,w+.9,.55,22.56,ivory)
    floor(cx,front+7,w+2,15,.061,'tile')
    for(const s of sides){
      const z=cz+s*10.5
      for(let i=0;i<n;i++){
        const x=cx+(i-(n-1)*.5)*21
        for(const [y,h] of [[2.8,3.69],[7.69,2.43],[9.88,1.05]])panes(x,y,z+.18*s,20.35,h,12,1,s)
        for(let k=-2;k<=2;k++)box(x+k*4.2,5.53,z+.43*s,.59,11.16,.72,ivory)
      }
      for(const y of [5.21,11.12])box(cx,y,z+.54*s,w+.42,1.15,.76,ivory)
      const px=cx+s*(w/2-.45)
      box(px,5.65,cz,1.13,11.5,18,0xffffff,glass())
      for(let i=-4;i<=4;i++)strip(px+s*.59,5.64,cz+i*2,.11,11.23,.16,ivory)
    }
    const span=n===5?29:22
    for(const i of [-1,0,1]){
      const x=cx+i*span,z=front+1.25
      box(x,6.46,z,7.31,12.93,3.64,brick)
      box(x,13.03,z,7.78,.47,4.26,ivory)
      block(x,z,7.31,3.64)
      panes(x,6.39,z+1.95,5.2,12.68,4,8)
      door(x,z+2.13)
      box(x,3.41,z+2.73,6.7,.28,1.51,metal)
      for(const k of sides){
        box(x+k*3.37,14.43,z,.25,2.94,.28,ivory)
        box(x+k*3.37,15.82,z-3,.24,.27,6,ivory)
      }
      box(x,15.82,z,6.94,.3,.27,ivory)
      box(x,15.82,z-6,6.94,.3,.27,ivory)
      box(x,14.39,z-6,.25,2.91,.29,ivory)
    }
    box(cx,11.44,front+3.61,12.4,1.75,.54,ivory)
    label(name,cx,11.46,front+3.93,10,1.64,0,'#9d4525')
    for(const s of sides){
      const x=cx+s*span*.51
      hedge(x,.6,front+3.21,span*.48,.98,2.2,2)
      tree(x,front+3.21,8.4,1,true)
    }
  }
  function services(){
    const x=-164,z=-235
    plot('综合服务楼',x,z,42,24)
    box(x,7.43,z,42,14.86,24,brick)
    box(x,15.11,z,42.4,.56,24.37,ivory)
    for(const s of sides){
      const f=z+12*s
      for(let j=0;j<3;j++){
        panes(x,2.07+5.03*j,f+.19*s,39.5,j===0?3.78:1.75,26,1,s)
        if(j>0)box(x,3.4+5.03*j,f+.21*s,40,.45,.33,ivory)
      }
      for(let k=-3;k<=3;k++)box(x+k*6.55,7.44,f+.58*s,.36,14.72,1.23,brick)
    }
    for(const [i,name] of ['校园超市','综合服务楼','洗浴中心'].entries()){
      const xx=x+13*(i-1)
      const col=[0x366288,0x98392d,0x337aa5][i]
      box(xx,4.68,-221.69,11.84,1.5,.51,col)
      label(name,xx,4.73,-221.39,8.09,1.08,0,'#fff4d2')
      door(xx,-222.27)
    }
    for(const s of sides){
      const cx=x+21*s
      box(cx,7.3,z,.38,13.33,11.65,0xffffff,glass())
      for(let i=-3;i<=3;i++)strip(cx+s*.24,7.18,z+i*1.93,.073,13.52,.096)
      for(let j=0;j<3;j++){
        strip(cx+s*.25,9.33+j*1.25,z+8,.079,.52,2.94)
        box(cx+s*.41,4.31+j*4.42,z,1.2,.61,12.32,brick)
      }
    }
    floor(-162,-217,47,10,.067,'tile')
    // Pocket park with the circular beds and table-tennis area.
    for(let i=0;i<5;i++){
      const xx=-234+i*4.33,zz=-193
      strip(xx,.81,zz,1.54,.12,2.75,0x405f80)
      strip(xx,.88,zz,.012,.01,2.67)
      strip(xx,.99,zz,1.57,.26,.041,metal)
      for(const k of sides)box(xx,.41,zz+k*.82,1,.8,.16,0x9e4136)
      block(xx,zz,1.5,2.75)
    }
    floor(-225,-193,23,7,.056,'tile')
  }

  function northPark(){
    // The lawn, hoop seats and suspended lights follow the 2026 dining gallery.
    const wood=0x955139,glow=new T.MeshBasicMaterial({color:0xffedc4})
    const hoop=new T.TorusGeometry(1.39,.094,6,28)
    const parasol=new T.ConeGeometry(1,1,9)
    floor(331,116.7,65,6,.056,'tile')
    floor(327,132,5,25,.056,'tile')
    for(const [i,title] of ['咖啡','烘焙','轻食','茶饮'].entries()){
      const x=310+i*13,z=109.5
      plot(i===1?'郑科公园北里':'',x,z,12.8,8)
      box(x,2.22,z,12.8,4.44,8,[0x9b5036,0x35454b,0x6f6a53,0x355749][i])
      box(x,4.53,z+.6,13.1,.23,9.74,0xd3cec1)
      panes(x,1.68,113.73,11.4,3.07,7,1)
      box(x,3.24,114.43,12.28,.27,2.24,0xe5dbbf)
      label(title,x,3.91,113.61,2.77,.79,0,'#fff7ed')
      box(x,1.07,114.12,7,.98,.52,wood)
      block(x,114,7,.8)
    }
    for(const x of [309,320,334,345]){
      const z=125
      block(x,z,3.82,3.82)
      item(cylinder,base,x,.76,z,.98,.115,.98,wood)
      item(cylinder,base,x,1.38,z,.07,2.76,.07,wood)
      item(parasol,base,x,2.84,z,2.75,.64,2.75,ivory)
      for(const s of sides){
        box(x+1.47*s,.51,z,.62,.105,.84,wood)
        for(const t of sides){
          item(beam,base,x+s*1.47,.28,z,.066,.77,.78,wood,0,0,t*.63,false)
        }
        box(x+s*1.8,.9,z,.062,.54,.79,0xf5e5c5)
      }
    }
    for(const z of [121.5,129]){
      for(let i=0;i<=5;i++){
        const x=304+10*i
        item(cylinder,base,x,2,z,.061,4,.061,wood)
        block(x,z,.2,.2)
        if(i===5)continue
        for(let j=0;j<8;j++){
          const a=j/8,b=(j+1)/8
          const y=3.98-2*a*(1-a),dy=3.98-2*b*(1-b)-y
          item(beam,base,x+10*a+.625,y+dy/2,z,1.28,.027,.025,metal,0,0,Math.atan2(dy,1.25),false)
          item(bush,glow,x+10*a,y-.086,z,.122,.14,.122,0xffffff,0,0,0,false)
        }
      }
    }
    for(let i=0;i<4;i++){
      const x=305+i*5.61
      item(hoop,base,x,1.46,136,1,1,3.3,0x849599)
      item(hoop,glow,x,1.46,136.22,1,.99,.47,0xfff6cb,0,0,0,false)
      strip(x,.58,136,2.12,.096,.66,wood)
      block(x,136,2.85,.75)
    }
    for(const x of [336,345,354]){
      for(const s of sides){
        item(beam,base,x+1.1*s,1.59,135.6,3.98,.096,4.33,ivory,0,0,-s*.957)
        item(beam,base,x+1.1*s,1.59,137.78,4.27,.086,.092,wood,0,0,-s*.957)
        strip(x+s*.61,.38,135.6,1.14,.52,1.24,0xb7633b)
      }
      block(x,135.6,4.29,4.42)
    }
  }
  function residence(x,z,w,d,name,staff=false){
    const h=staff?20.7:21
    wing(name,x,z,w,d,h,pale,!staff)
    const front=z+d/2
    if(!staff){
      for(let j=0;j<6;j++){
        const y=j*3.5
        box(x,y+.62,front+1.13,w,1.15,.21,brick)
        box(x,y+.055,front+.58,w,.16,1.32,ivory)
        strip(x,y+1.18,front+1.13,w,.09,.28)
      }
      const bays=Math.round(w/7.3)
      for(let i=0;i<=bays;i++)box(x+(w-.4)*(i/bays-.5),h/2,front+.64,.35,h,1.41,ivory)
      box(x,h,front+.58,w+.36,.27,1.65,ivory)
      block(x,front+.62,w,1.24)
      box(x,10.67,front+1.19,5.56,21.4,.48,rust)
      panes(x,12.52,front+1.55,4.52,17.91,3,10)
    }else{
      for(const s of sides){
        box(x+s*w*.23,h/2,front+.66,w*.27,h,1.32,0xba644c)
        for(let i=0;i<6;i++)panes(x+s*w*.23,i*3.45+1.99,front+1.39,w*.27,1.95,5,1)
        block(x+s*w*.23,front+.66,w*.27,1.42)
      }
    }
    const f=front+(staff ? .16 : 1.72)
    door(x,f,4.52)
    box(x,3.72,f+.56,6.18,.64,2.13,staff?rust:metal)
    if(name)label(name,x,3.74,f+1.67,4.18,.58,0,'#fffbde')
    // Water-heater arrays and service cores in aerial views.
    for(let j=0;j<2;j++){
      const dx=x+w*.27
      item(beam,base,dx,h+1.09,z+2.8*j-1.5,w*.32,.15,2.37,0x39576c,0,.25)
      strip(dx,h+1.42,z+2.8*j-2.59,w*.32,.26,.25,0xbbc7c8)
    }
  }
  function housing(){
    for(const z of [90,19,-30,-91,-147,-222,-255]){
      for(const x of [-348,-289])residence(x,z,43,14,z===19&&x===-348?'南苑公寓':'')
    }
    for(const z of [-91,-135,-174])residence(-172,z,56,14,z===-91?'南苑公寓':'')
    wing('',-132,-158,10,46,20.8)
    for(const z of [-94,-148,-249])residence(-226,z,22,14,z===-148?'教师公寓':'',true)
    for(const z of [55,94])for(const x of [257,332])residence(x,z,61,14,x===332&&z===55?'北苑四号公寓':'')
    // Clinic at the end of the first floor of North Residence 4.
    box(353,2.56,63.67,16,5.09,1.26,ivory)
    box(353,.55,64.32,16,1.1,.27,rust)
    door(347.61,64.33,3.67)
    box(347.62,3.44,64.84,4.6,.42,1.47,brick)
    box(354.9,3.39,64.49,10.51,2.32,.26,0x235b94)
    box(350.8,3.39,64.65,2.32,2.32,.09,ivory)
    strip(350.8,3.39,64.72,.52,1.52,.08,0xb9343a)
    strip(350.8,3.39,64.73,1.52,.52,.08,0xb9343a)
    label('郑州科技学院',355.82,3.88,64.69,6.86,.83,0,'#f0f7ff')
    label('卫生所',355.82,2.84,64.69,3.74,1.01,0,'#ffffff')
    block(353,63.86,16,1.43)
    plots.push([353,63.86,16,1.43,'校卫生所'])
    floor(350,66,24,5.11,.043,'tile')
  }


  function engineering(){
    floor(-313,137,122,15,.044,'tile')
    for(const [i,name] of ['现代焊接技术训练中心','工程训练与创新中心','汽车综合实训室'].entries()){
      const x=[-353,-311,-278][i],w=i===2?26:35
      plot(name,x,121,w,23)
      box(x,4.16,121,w,8.32,23,0xe7e3d8)
      box(x,8.39,121,w+1,.52,24,0x627990)
      for(const s of sides){
        item(beam,base,x,9.51,121+6*s,w+1,.24,12.38,0x7899af,0,.16*s)
        panes(x,5.77,121+11.59*s,w-1,2.67,18,2,s)
      }
      for(let j=-4;j<=4;j++)box(x+(w-.8)*j/8,4.18,133,.42,8.26,.77,0x7e8ea0)
      for(let j=-1;j<=1;j++){
        const xx=x+7.42*j
        box(xx,2.27,133.13,6.26,4.52,.63,metal)
        for(let k=0;k<9;k++)strip(xx,.43+.44*k,133.47,6,.083,.12,0x99a3ac)
        strip(xx,3,133.51,6,.69,.18,0x35495b)
      }
      box(x,4.54,134.25,24,.28,3.05,0x436b87)
      box(x,7.74,133.58,24,1.84,.41,0x245489)
      label(name,x,7.72,133.83,18.92,1.38,0,'#f5faff')
      for(const s of sides){
        for(const j of [0,1,2])strip(x+11.74*s,1.33,133.47+j*1.38,.26,2.63,.31,j===1?0x4d5159:0xe8ac41)
        for(let j=0;j<5;j++)strip(x+11.82*s,.074,135+j*1.64,3.1,.04,.16,0xffdd75)
        block(x+11.74*s,134.91,.29,3.2)
      }
      block(x,133.11,w,1.24)
    }
  }
  function athletics(){
    // Main hall with seven north-light ridges and the continuous colonnade.
    plot('体艺中心',-181,115,75,29)
    box(-181,9.15,115,75,18.3,29,0xbc8168)
    box(-181,18.36,115,76,.47,29.8,0xb65759)
    for(let i=0;i<7;i++){
      const x=-211+i*10
      for(const s of sides){
        item(beam,base,x+2.5*s,19.29,115,5.39,.27,24,0xb74f53,0,0,-s*.36)
      }
      box(x,19.19,115,3.59,1.34,23.84,ivory)
    }
    for(const s of sides){
      const z=115+14.5*s
      panes(-181,14.72,z+.19*s,74.44,2.41,18,1,s)
      box(-181,17.37,z+.61*s,76,2.22,1.43,ivory)
      box(-181,4.22,z+1.93*s,75,.64,4.39,ivory)
      for(let k=0;k<5;k++){
        const x=-212.15+k*15.54
        panes(x,5.94,z+.18*s,1.68,2.86,2,1,s)
        strip(x,7.35,z+.4*s,2.71,.32,.58)
      }
      for(let k=0;k<6;k++)strip(-181,5.05+k*1.47,z+.04*s,74.91,.065,.12,0xcd9c83)
      for(let j=0;j<12;j++){
        const x=-216.66+j*6.47
        box(x,2.15,z+3.71*s,.36,4.3,.39,ivory)
        block(x,z+3.71*s,.36,.39)
        strip(x,14.71,z+.52*s,.38,3.32,.56)
        if(j%2)door(x-3.24,z,3.54,s)
      }
    }
    plot('体育馆',-136,115,15,34)
    box(-136,9.38,115,15,18.76,34,ivory)
    box(-136,18.97,115,15.53,.55,34.56,0xd4d5cb)
    panes(-136,2.21,132.24,12,4.19,8,2)
    label('体艺中心',-136,11.88,132.15,9.35,2.27,0,'#95622a')
    for(const s of sides){
      strip(-136+s*6.49,10.16,132.09,.43,12.84,.22,0xd5cabc)
      for(let i=0;i<4;i++)strip(-136+s*6.49,9.74+i*.96,132.23,.37,.53,.13,0x928679)
    }
    box(-136,5.1,133.26,14,.46,4.15,ivory)
    door(-136,132.58,6.48)
    panes(-136,9.16,97.76,8.76,12.37,5,7,-1)
    box(-136,3.95,96.71,13.5,.51,3.79,ivory)
    door(-136,97.53,6.48,-1)
    floor(-181,96,78,10,.046,'tile')
    floor(-136,93,13,12,.041,'tile')
    item(cylinder,base,-119,8.44,115,13.57,16.88,14.29,0xb46952)
    item(cylinder,base,-119,16.95,115,13.66,.34,14.36,0xa43c35)
    for(let j=-1;j<=7;j++){
      const a=(j+.5)*pi/6, x=-119+13.25*Math.sin(a),z=115+13.96*Math.cos(a)
      box(x,9.23,z,2.06,7.94,.46,0xffffff,glass(),a)
    }
    for(let i=-4;i<=4;i++)block(-119,115+i*3.14,27*Math.sqrt(1-(i/4.61)**2),3.15)
    plots.push([-119,115,27,28,''])
    floor(-163,137,118,15,.062,'tile')
  }

  activities()
  colleges()
  refectory(-80,-237,5,'南苑餐厅')
  refectory(257,122,3,'成乾餐厅')
  services()
  housing()
  northPark()
  engineering()
  athletics()
}

