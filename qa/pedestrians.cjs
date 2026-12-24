const assert=require('node:assert/strict')
const path=require('node:path')
const Module=require('node:module')
const T=require('three')
const {buildSync}=require('esbuild')

// Exercise the real Three.js instance matrices without requiring a GPU.
const root=path.resolve(__dirname,'..')
const compiled=buildSync({entryPoints:[path.join(root,'pedestrians.js')],bundle:true,
 platform:'node',format:'cjs',write:false,external:['three']}).outputFiles[0].text
const mod=new Module(path.join(root,'pedestrians.qa.cjs'),module)
mod.filename=path.join(root,'pedestrians.qa.cjs')
mod.paths=module.paths
mod._compile(compiled,mod.filename)
const ground=()=>.067
const scene=new T.Scene()
const {root:people,update,roamers}=mod.exports.createPedestrians({scene,blocks:[],ground,spots:[]})
const matrix=new T.Matrix4(),position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3()
function parts(){
 const out=[]
 for(const mesh of people.children){
  assert(mesh.isInstancedMesh,'All students and props must use shared instance batches')
  assert(mesh.count<=mesh.instanceMatrix.count,'Instance capacity exceeded')
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix)
   assert(Array.from(matrix.elements).every(Number.isFinite),'Invalid pose matrix '+mesh.geometry.type+' '+i+'/'+mesh.count+' '+JSON.stringify(matrix.elements))
   matrix.decompose(position,rotation,scale)
   out.push({mesh,position:position.clone(),scale:scale.clone(),rotation:rotation.clone(),
    matrix:matrix.clone()})
  }
 }
 return out
}
const near=(x,z,r=.85)=>parts().filter(p=>Math.hypot(p.position.x-x,p.position.z-z)<r)
const cueTime=(p,index)=>{
 const wander=p.wander
 const before=wander.cues.slice(0,index).reduce((sum,c)=>sum+c.wait+c.move,0)
 return (((before-wander.phase)%wander.total)+wander.total)%wander.total+.05
}
const count=people.children.length
assert.equal(count,6,'NPC embellishment adds too many draw batches')
assert.equal(roamers.length,8,'There should be eight small-range walkers')
assert(count<=6)
for(const p of roamers){
 const cues=p.wander.cues
 assert.ok(p.range>=3.5&&p.range<=5.5,`Walking range outside a few metres: ${p.range}`)
 let pathLength=0,walkingTime=0
 for(const cue of cues){
  assert.ok(Math.hypot(cue.x-p.x,cue.z-p.z)<=p.range+.001,'Stop outside walker range')
  assert.ok(cue.length>=.5,'Two consecutive stops form a zero-length leg')
  assert.ok(Math.abs(Math.hypot(cue.dx,cue.dz)-1)<1e-10,'Bad walking direction')
  assert.ok(Math.abs(cue.dx*cue.length-(cue.next.x-cue.x))<1e-9)
  assert.ok(Math.abs(cue.dz*cue.length-(cue.next.z-cue.z))<1e-9)
  assert.ok(cue.wait>=.45&&cue.wait<=5,'Rest durations out of range')
  pathLength+=cue.length;walkingTime+=cue.move
 }
 assert.ok(pathLength>8,'Walker route is too short to read as walking')
 assert.ok(walkingTime/p.wander.total>.45,'Cycle leaves too little time for walking')
 // At the beginning of every resting cue, its prop is in the student's hands.
 for(const [index,cue] of cues.entries()){
  const t=cueTime(p,index)
  update(cue.x+3,cue.z+3,t,false,false)
  const nearby=near(cue.x,cue.z)
  if(cue.pose){
   assert(nearby.some(part=>part.mesh.geometry.type==='BoxGeometry'),`Missing ${cue.pose} at ${cue.x}, ${cue.z}`)
   assert(nearby.some(part=>part.scale.x>.19&&part.scale.x<.24&&part.scale.y>.21&&part.scale.y<.25),'Missing reader head')
  }
  if(cue.seat){
   const shoes=nearby.filter(part=>part.scale.y>.06&&part.scale.y<.083&&part.scale.z>.08&&part.scale.z<.2&&part.scale.x>.08&&part.scale.x<.1)
   assert(shoes.length>=2,`Missing seated shoes at ${cue.x}, ${cue.z}`)
   for(const shoe of shoes){
    assert(Math.abs(shoe.position.y-shoe.scale.y-ground(cue.x,cue.z))<.015,'Seated foot floats or sinks')
    assert(Math.abs(shoe.position.x)<30.18,'Seated legs intersect the front of the bench')
   }
   const heads=nearby.filter(part=>part.scale.x>.19&&part.scale.x<.24&&part.scale.y>.21&&part.scale.y<.25)
   assert(heads.some(part=>part.position.y>1.38&&part.position.y<1.66),'Seated head is at standing height')
   const up=part=>new T.Vector3(0,1,0).applyQuaternion(part.rotation)
   const thighs=nearby.filter(part=>part.mesh.geometry.type==='LatheGeometry'&&part.scale.x>.085&&part.scale.x<.096&&
    part.scale.y>.16&&part.scale.y<.21&&Math.abs(up(part).y)<.15)
   assert.equal(thighs.length,2,'Seated thighs do not extend horizontally from the seat')
   const shins=nearby.filter(part=>part.mesh.geometry.type==='LatheGeometry'&&part.scale.x>.069&&part.scale.x<.08&&
    part.scale.y>.25&&Math.abs(up(part).y)>.99)
   assert.equal(shins.length,2,'Seated knees are not bent above planted feet')
  }
  // During a walking leg there is no book or phone in hand, and limbs move.
  const travel=index===0?cue:null
  if(travel){
   const sample=u=>{
    const t=cueTime(p,index)+cue.wait+u
    update(travel.x+travel.dx*travel.length*.5+3,travel.z+travel.dz*travel.length*.5+3,t,false,false)
    const mid=near(travel.x+travel.dx*travel.length*.5,travel.z+travel.dz*travel.length*.5,.6)
    assert(!mid.some(part=>part.mesh.geometry.type==='BoxGeometry'),'Reader holds prop while walking')
    return mid.map(part=>Array.from(part.matrix.elements).map(n=>n.toFixed(5)).join(',')).sort().join('|')
   }
   assert.notEqual(sample(cue.move*.5),sample(cue.move*.5+.18),'Walking limbs do not animate')
  }
 }
}
for(const air of [false,true])for(const night of [false,true])for(const t of [0,.42,1.7,12,90,1337]){
 update(0,90,t,night,air,{position:new T.Vector3(0,2,97)})
 parts()
 assert.equal(people.children.length,count,'Animation allocates new scene meshes')
}
update(1000,1000,0,false,false)
assert(people.children.every(mesh=>mesh.count===0&&!mesh.visible),'Distant NPC batches remain visible')
console.log('Eight roamer routes, bounded stops, book/phone poses, seated feet, walking arm/leg motion, finite matrices, batch capacity and distance culling passed')
