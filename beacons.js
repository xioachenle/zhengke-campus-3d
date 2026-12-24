import * as T from 'three'

// Distances are measured to the playable photo position, not the building
// or the label's offset on the illustrated campus map.
export const checkInRadius=9
export function meters(d){
 return (d>0.05&&d<10?d.toFixed(1):Math.round(d))+' 米'
}
export function createBeacons(scene,spots,visited,icon,ground){
 const layer=document.getElementById('beacons')
 const root=new T.Group(),projected=new T.Vector3()
 scene.add(root)
 const ring=new T.RingGeometry(1.24,1.31,64)
 const dash=new T.RingGeometry(1.41,1.47,12,1,0,Math.PI*.35)
 const material=hex=>new T.MeshBasicMaterial({color:hex,transparent:true,opacity:.93,depthWrite:false,side:T.DoubleSide})
 const gold=material(0xffd440),mint=material(0x4ef4bb)
 const nodes=spots.map(([name,x,z],i)=>{
  const marker=document.createElement('div')
  marker.className='beacon';marker.dataset.spot=i;marker.hidden=true
  marker.innerHTML='<div class="tag"><i>'+icon('camera')+icon('check')+'</i><span></span><b class="distance"></b></div><div class="stem"></div>'
  marker.querySelector('span').textContent=name
  layer.append(marker)
  const hoop=new T.Group()
  hoop.position.set(x,ground(x,z,0)+.022,z)
  hoop.rotation.x=-Math.PI/2
  hoop.add(new T.Mesh(ring,gold))
  for(let j=0;j<4;j++){
   const arc=new T.Mesh(dash,gold)
   arc.rotation.z=j*Math.PI/2;hoop.add(arc)
  }
  root.add(hoop)
  return {i,x,z,marker,hoop,readout:marker.querySelector('.distance'),distance:0,
   done:false,left:0,top:0,width:0,line:0,last:'',shown:false}
 })
 const visible=[],placed=[]
 let lastWidth=0,lastHeight=0
 function update(x,z,t,camera,hidden,air){
  layer.hidden=hidden
  root.visible=!hidden&&!air
  if(hidden)return
  camera.updateMatrixWorld()
  const w=window.innerWidth,h=window.innerHeight,small=w<=700
  const compact=w<960||h<540
  const landscape=h<=540&&w>=540
  const topEdge=landscape?108:small?174:128
  const maxTags=small?2:compact?3:5
  const tagHeight=small?27:32
  visible.length=placed.length=0
  if(lastWidth!==w||lastHeight!==h){
   lastWidth=w;lastHeight=h
   // Reserve space for three digits, even while the number is changing.
   for(const p of nodes)p.width=Math.ceil((small?12:13)*spots[p.i][0].length)+(small?94:107)
  }
  for(const p of nodes){
   const d=p.distance=Math.hypot(p.x-x,p.z-z)
   const done=visited.has(p.i)
   if(done!==p.done){
    p.done=done
    p.marker.classList.toggle('done',done)
    for(const mesh of p.hoop.children)mesh.material=done?mint:gold
   }
   const distance=meters(d)
   if(p.last!==distance){p.last=distance;p.readout.textContent=distance}
   p.hoop.visible=d<65
   if(p.hoop.visible)p.hoop.rotation.z=t*.43
   p.shown=false
   // The current spot is already labelled beside the compass. Its ring stays
   // at ground level so the icon never occludes the player's face.
   if(!air&&d<=checkInRadius)continue
   projected.set(p.x,p.hoop.position.y+(air?.2:2.45),p.z).project(camera)
   if(projected.z< -1||projected.z>1||Math.abs(projected.x)>.994||Math.abs(projected.y)>1)continue
   p.px=(projected.x+1)*w*.5
   p.py=(1-projected.y)*h*.5
   // On foot lift navigation pins above the buildings, leaving their tips
   // aligned with the waypoint. In aerial view use shorter stems.
   const lift=air?19:Math.min(h*.142,40+d*.85)
   p.anchor=p.py-Math.min(lift*.38,45)
   p.top=Math.round(Math.min(p.py-lift-tagHeight,h*(air?.78:.58)))
   if(p.anchor<topEdge+tagHeight+9)continue
   p.left=Math.round(T.MathUtils.clamp(p.px-p.width/2,9,w-9-p.width))
   visible.push(p)
  }
  visible.sort((a,b)=>a.distance-b.distance)
  for(const p of visible){
   if(placed.length>=maxTags)break
   p.top=Math.max(topEdge,p.top)
   // When collinear, keep the closer target readable. Never draw a long
   // leader through the text of another pin.
   if(placed.some(q=>Math.abs(p.px-q.px)<36))continue
   for(let n=0;n<maxTags;n++){
    const other=placed.find(q=>p.left<q.left+q.width+9&&q.left<p.left+p.width+9&&
      p.top<q.top+tagHeight+8&&p.top+tagHeight+8>q.top)
    if(!other)break
    p.top=other.top-tagHeight-9
   }
   if(p.top<topEdge||!landscape&&w<=960&&p.left<(small?116:134)&&p.top<232)continue
   if(placed.some(q=>p.px>q.left-2&&p.px<q.left+q.width+2&&p.top<q.top&&p.anchor>q.top))continue
   if(p.top+tagHeight>h-88)continue
   p.shown=true;placed.push(p)
   const s=p.marker.style
   s.transform='translate3d('+p.left+'px,'+p.top+'px,0)'
   s.width=p.width+'px'
   s.setProperty('--pin',Math.round(p.px-p.left)+'px')
   s.setProperty('--stem',Math.round(T.MathUtils.clamp(p.anchor-p.top-tagHeight,9,h*.123))+'px')
  }
  for(const p of nodes)if(p.marker.hidden===p.shown)p.marker.hidden=!p.shown
 }
 return {root,update}
}
