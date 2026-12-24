const {pathToFileURL}=require('url')
const {resolve}=require('path')
;(async()=>{
 const browser=await require('./browser.cjs')()
 try{
  let p=await browser.newPage({viewport:{width:1440,height:900}})
  p.on('pageerror',e=>console.error(e))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,550))})
  await p.goto(pathToFileURL(resolve('index.html')).href)
  await p.waitForSelector('#load',{state:'hidden'})
  console.log(await p.locator('body').innerText())
  const snap=async n=>{await p.waitForTimeout(420);await p.screenshot({path:'qa/v3-'+n+'.jpg',quality:92})}
  await snap('spawn')
  await p.keyboard.press('p')
  await snap('photo')
  await p.keyboard.press('Escape')
  await p.keyboard.press('m')
  await snap('map')
  await p.keyboard.press('Escape')
  await p.keyboard.press('b')
  await snap('album')
  await p.keyboard.press('Escape')
  await p.keyboard.press('n')
  await snap('night')
  await p.keyboard.press('n')
  for(let i=0;i<3;i++){await p.keyboard.press('t');await snap('season'+i)}
  await p.keyboard.press('t')
  for(let w of [1024,768,390]){
   await p.setViewportSize({width:w,height: w==390?844:720});await snap('screen'+w)
  }
  await p.click('#season');await snap('picker')
  await p.click('#seasons button:last-child')
  await p.click('#snap');await snap('mobilephoto')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
