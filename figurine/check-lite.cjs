const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({executablePath:chromium.executablePath(),args:['--enable-unsafe-swiftshader']})
try {
const p=await b.newPage({viewport:{width:1320,height:850},reducedMotion:'reduce'})
p.on('pageerror',e=>console.error(e.message))
p.on('console',e=>{if(e.type()==='error') console.log(e.text())})
const html=fs.readFileSync(path.join(__dirname,'Winter-Thanos.html'),'utf8').replace(fs.readFileSync(path.join(__dirname,'Winter-Thanos.glb')).toString('base64'),fs.readFileSync(path.join(__dirname,'Winter-Thanos-Lite.glb')).toString('base64'))
await p.setContent(html)
await p.waitForFunction(()=>!document.querySelector('#status').textContent,null,{timeout:15000})
const shot=async name=>{await p.waitForTimeout(290);await p.screenshot({path:path.join(__dirname,name+'.jpg'),quality:94})}
await shot('Lite')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
