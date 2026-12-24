const {pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
 const b=await require('./browser.cjs')(),p=await b.newPage({viewport:{width:1280,height:720}})
 const errs=[]
 p.on('pageerror',e=>errs.push(e.message))
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
 await p.waitForSelector('#load',{state:'hidden'})
 const radar=()=>p.evaluate(()=>document.querySelector('#radar').toDataURL())
 for(let i=0;i<24;i++){
    await p.keyboard.press('m');await p.locator('#spots button').nth(i).click();await p.waitForTimeout(280)
    let before=await radar()
    await p.keyboard.down('w');await p.waitForTimeout(320);await p.keyboard.up('w');await p.waitForTimeout(120)
    if(await radar()===before)errs.push('Cannot walk from '+i)
 }
 await p.reload();await p.waitForSelector('#load',{state:'hidden'})
 // Visiting without pressing the shutter should not create any stamps.
 assert.match(await p.locator('#count').innerText(),/0\s*\/\s*24/)
 for(let q of ['high','fast','auto']){
    await p.click('#help');await p.locator('[data-quality='+q+']').click()
    await p.waitForTimeout(350);console.log(q,await p.evaluate(()=>view.width+'x'+view.height))
 }
 await p.keyboard.press('F3');await p.waitForTimeout(1400);console.log('counter:',await p.locator('#fps').innerText())
 console.log('24 walk tests',errs)
 await b.close();assert.deepEqual(errs,[])
})().catch(e=>{console.error(e);process.exit(1)})

