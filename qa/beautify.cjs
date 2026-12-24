const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const esbuild=require('esbuild')

// Build a disposable test page with scene inspection access. The released
// game has no test controls or exported application state.
async function main(){
 const root=path.resolve(__dirname,'..'),file=path.join(root,'.cache','beautify-check.html')
 const source=fs.readFileSync(path.join(root,'main.js'),'utf8')+`
 import {bakeSunlight as qaBake,shadowX as qaX,shadowZ as qaZ} from './sunlight.js';
 import {blocks as qaBlocks} from './world.js';
 window.__campusQA={
  get ready(){return !!pedestrians},
  get renderer(){return renderer},
  blocks:qaBlocks,
  get roamers(){return pedestrians.roamers.map(p=>({home:[p.x,p.z],range:p.range,speed:p.speed,
   look:p.look,dayOnly:p.dayOnly,total:p.wander.total,phase:p.wander.phase,ramp:p.wander.ramp,
   cues:p.wander.cues.map(c=>({x:c.x,z:c.z,angle:c.angle,nextAngle:c.nextAngle,heading:c.heading,
    dx:c.dx,dz:c.dz,length:c.length,move:c.move,wait:c.wait,pose:c.pose??null,seat:!!c.seat}))}))},
  view(a,b,turn=0,tilt=-.076,flight=false,alt=88,at=12){
   x=a;z=b;yaw=turn;pitch=tilt;air=flight;height=alt;paused=true;time=at;
   tourTime=-1;clear();
  },
  climate(s,n){changeSeason(s,n)},quality:setQuality,
  inspect(){return {trees:trees.length,people:pedestrians.root.children.filter(o=>o.visible).map(o=>o.count),
   calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}},
  mask(){
   const sample=new T.Scene(),box=new T.Mesh(new T.BoxGeometry(4,10,4),new T.MeshLambertMaterial());
   box.position.set(-10,5,-10);box.castShadow=true;sample.add(box);
   const previous=renderer.getRenderTarget(),original=box.material;
   const target=qaBake(sample,renderer,true),data=new Uint8Array(4);
   function pixel(x,z){
    const px=Math.floor((x/896+.5)*target.width),pz=Math.floor((z/512+.625)*target.height);
    renderer.readRenderTargetPixels(target,px,pz,1,1,data);return data[0];
   }
   const result={occluded:pixel(-10+qaX*5,-10+qaZ*5),clear:pixel(-30,-30),
    restored:renderer.getRenderTarget()===previous&&box.material===original&&box.visible};
   target.dispose();box.geometry.dispose();box.material.dispose();return result;
  }
 };
 `
 const js=esbuild.buildSync({stdin:{contents:source,resolveDir:root,loader:'js'},bundle:true,write:false,minify:true,
  loader:{'.glb':'binary','.font':'dataurl'},target:'es2020'}).outputFiles[0].text
 let html=fs.readFileSync(path.join(root,'game.html'),'utf8')
 html=html.replace('<!--SCRIPT-->',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
 html=html.replace('/*STYLE*/',()=>fs.readFileSync(path.join(root,'game.css'),'utf8').replace('title.font',
  'data:font/ttf;base64,'+fs.readFileSync(path.join(root,'title.font')).toString('base64')))
 fs.writeFileSync(file,html)
 const browser=await require('./browser.cjs')()
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(pathToFileURL(file).href)
  await page.waitForFunction(()=>window.__campusQA?.ready,{},{timeout:45000})
  await page.locator('#load').waitFor({state:'hidden'})
  const mask=await page.evaluate(()=>__campusQA.mask())
  assert.ok(mask.occluded>200,JSON.stringify(mask))
  assert.equal(mask.clear,0)
  assert.equal(mask.restored,true)
  console.log('Sun mask projection and renderer restoration passed',mask)
  const roamers=await page.evaluate(()=>__campusQA.roamers),blocks=await page.evaluate(()=>__campusQA.blocks)
  assert.equal(roamers.length,8)
  let routeSamples=0
  for(const p of roamers){
   const seat=p.cues.find(cue=>cue.seat)
   const ownBench=seat&&blocks.find(([x,z,w,d])=>Math.abs(seat.x-x)<w&&Math.abs(seat.z-z)<d&&d>1&&d<2)
   if(seat)assert(ownBench,'Seated route not aligned to a bench')
   const ignore=blocks.indexOf(ownBench)
   for(const [index,cue] of p.cues.entries()){
    assert(Math.hypot(cue.x-p.home[0],cue.z-p.home[1])<=p.range+.01,'Stop outside declared walking range')
    const next=p.cues[(index+1)%p.cues.length]
    const steps=Math.max(1,Math.ceil(cue.length/.12))
    for(let k=0;k<=steps;k++){
     const s=k/steps,x=cue.x+(next.x-cue.x)*s,z=cue.z+(next.z-cue.z)*s
     const clash=blocks.findIndex(([bx,bz,w,d],i)=>i!==ignore&&
      Math.abs(x-bx)<w+.3&&Math.abs(z-bz)<d+.3)
     assert.equal(clash,-1,'Walking route hits obstacle '+clash+' near '+x.toFixed(2)+', '+z.toFixed(2))
     routeSamples++
    }
   }
  }
  console.log('Eight bounded walking routes clear of campus obstacles:',routeSamples,'samples')
  for(const quality of ['high','fast'])for(let season=0;season<4;season++){
   await page.evaluate(({quality,season})=>{__campusQA.quality(quality);__campusQA.climate(season,false);
    __campusQA.view(0,154)}, {quality,season})
   await page.waitForTimeout(300)
   const stats=await page.evaluate(()=>__campusQA.inspect())
   assert.ok(stats.trees>500)
   assert.ok(stats.people.some(n=>n>0))
   if(season===0)await page.screenshot({path:'qa/beautify-'+quality+'.jpg',quality:90})
   console.log(quality,'season',season,stats)
  }
  await page.keyboard.press('h')
  for(const [name,args] of [
   ['trees',[24,110,Math.PI/2,.08]],
   ['sunlight',[170,-145,-.65,-.55,true,82]],
   ['library',[0,70,0,.141]],
   ['benches',[-25,110.55,-Math.PI/2,-.1]]
  ]){
   await page.evaluate(args=>{__campusQA.quality('high');__campusQA.climate(0,false);__campusQA.view(...args)},args)
   await page.waitForTimeout(350)
   await page.screenshot({path:'qa/beautify-'+name+'.jpg',quality:91})
  }
  for(const [name,id,offset,alt] of [
   ['walk-reader',0,[2.95,-6.9],1.75],
   ['walk-phone',1,[.45,-3.9],1.75],
   ['walk-plaza',2,[4.8,-1.8],1.8],
   ['walk-bench-book',4,[5.6,-2.8],1.85],
   ['walk-bench-phone',5,[-.4,5.5],1.85]
  ]){
   const p=roamers[id],cue=p.cues[0]
   const time=(((cue.wait+cue.move*.5-p.phase)%p.total)+p.total)%p.total
   const target=[cue.x+cue.dx*cue.length*.5,cue.z+cue.dz*cue.length*.5]
   const camX=target[0]+offset[0],camZ=target[1]+offset[1]
   const dx=target[0]-camX,dz=target[1]-camZ
   await page.evaluate(({camX,camZ,yaw,pitch,alt,time})=>{
    __campusQA.climate(0,false);__campusQA.view(camX,camZ,yaw,pitch,true,alt,time)
   },{camX,camZ,yaw:Math.atan2(dx,-dz),pitch:Math.atan2(1.05-alt,Math.hypot(dx,dz)),alt,time})
   await page.waitForTimeout(350)
   await page.screenshot({path:'qa/beautify-'+name+'.jpg',quality:91})
  }
  await page.evaluate(()=>{__campusQA.climate(3,true);__campusQA.view(0,154)})
  await page.waitForTimeout(350)
  await page.screenshot({path:'qa/beautify-winter-night.jpg',quality:90})
  assert.deepEqual(errors,[])
  console.log('Eight daylight combinations, winter night, foliage, walking NPCs and rendering passed without browser errors')
 }finally{await browser.close();fs.unlinkSync(file)}
}
main().catch(e=>{console.error(e);process.exitCode=1})
