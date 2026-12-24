const {pathToFileURL}=require('url')
;(async()=>{
 let b=await require('./browser.cjs')(),p=await b.newPage({viewport:{width:1440,height:900}})
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,380))})
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href);await p.waitForSelector('#load',{state:'hidden'})
 await p.keyboard.press('g')
 await p.evaluate(()=>{
    window.flight=[]
    function mark(t){flight.push(t);if(document.querySelector('#hud').classList.contains('cinema'))requestAnimationFrame(mark)}
    requestAnimationFrame(mark)
 })
 for(let j=0;j<10;j++){
   await p.waitForTimeout(4070);await p.screenshot({path:'qa/newtour'+j+'.jpg',quality:90})
 }
 await p.waitForFunction(()=>!document.querySelector('#hud').classList.contains('cinema'))
 console.log(await p.evaluate(()=>{
 let t=flight.slice(1).map((x,i)=>x-flight[i]).sort((a,b)=>a-b)
 return {seconds:(flight.at(-1)-flight[0])/1000,avg:1000*t.length/(flight.at(-1)-flight[0]),p95:t[Math.floor(t.length*.95)],max:t.at(-1)}
 }))
 await p.keyboard.press('m')
 for(let j of [0,4,7,11]){
  await p.locator('#spots button').nth(j).click()
  await p.waitForTimeout(2700)
  await p.screenshot({path:'qa/clean'+j+'.jpg',quality:95})
  await p.keyboard.press('m')
 }
 console.log('errors',errors)
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})

