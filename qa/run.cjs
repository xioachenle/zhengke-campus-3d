const {chromium}=require('playwright')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
const browser=await chromium.launch({executablePath:chromium.executablePath(),args:process.argv.includes('--cpu')?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1920,height:1080}})
p.on('pageerror',e=>console.log('Error',e.message))
p.setDefaultTimeout(90000)
await p.addInitScript(()=>{
const s=window.stats={n:0,calls:0,tris:0,t:[],gpu:''},pr=WebGL2RenderingContext.prototype
const old=HTMLCanvasElement.prototype.getContext
HTMLCanvasElement.prototype.getContext=function(type,...o){const gl=old.call(this,type,...o);if(gl&&type=='webgl2'){const info=gl.getExtension('WEBGL_debug_renderer_info');if(info)s.gpu=gl.getParameter(info.UNMASKED_RENDERER_WEBGL)}return gl}
for(let k of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
 let raw=pr[k];pr[k]=function(...a){s.calls++;s.tris+=(k.includes('Elements')?a[1]:a[2])*(k.includes('Instanced')?a.at(-1):1)/3;return raw.apply(this,a)}
}
})
await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href)
await p.waitForSelector('#load',{state:'hidden'})
await p.waitForTimeout(500)
await p.keyboard.down('Shift');await p.keyboard.down('d');await p.keyboard.down('KeyE')
let data=await p.evaluate(async()=>{
 const t=[],s=window.stats
 let n=0,last=performance.now(),start=last;s.calls=s.tris=0
 do{await new Promise(requestAnimationFrame);let now=performance.now();t.push(now-last);last=now;n++} while((last-start<6000||n<12)&&last-start<12000)
 t.sort((a,b)=>a-b)
 return {renderer:s.gpu,viewport:[view.width,view.height],FPS:+(n*1000/(last-start)).toFixed(1),p50:Math.round(t[n>>1]),p95:Math.round(t[Math.floor(n*.95)]),calls:Math.round(s.calls/n),triangles:Math.round(s.tris/n)}
})
console.log(JSON.stringify(data))
await browser.close()
if(data.FPS<30)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(2)})



