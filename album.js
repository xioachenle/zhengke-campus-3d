// Thumbnails and full-size originals live in separate stores so opening the
// collection does not decode a whole trip's worth of high-res images.
const $=id=>document.getElementById(id)
const seasons=['春','夏','秋','冬']
function connect(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('zit.jianguo.photos',1)
  req.onupgradeneeded=()=>{
   req.result.createObjectStore('index',{keyPath:'id'})
   req.result.createObjectStore('images')
  }
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
  req.onblocked=()=>reject(new Error('blocked'))
 })
}
function query(request){
 return new Promise((resolve,reject)=>{
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })
}
function add(db,record,src){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['index','images'],'readwrite')
  tx.objectStore('index').add(record)
  tx.objectStore('images').add(src,record.id)
  tx.oncomplete=resolve
  tx.onabort=()=>reject(tx.error)
 })
}
// The private preview is sandboxed and cannot use browser storage. Keep its
// metadata separate from the PNG chunks, just as in the offline edition.
async function photoStore(){
 if(window.claude?.use){
  const db=await window.claude.use('db')
  if(db){
   const index=db.collection('photos')
   const part=(id,n)=>db.doc('photos/'+id+'/parts/'+n)
   return {
    list:async()=> (await index.get()).docs.map(d=>d.data()),
    save:async(record,src)=>{
     // Leave room for the document envelope within the 256 KiB limit.
     const chunk=245760,parts=Math.ceil(src.length/chunk)
     for(let i=0;i<parts;i++)await part(record.id,i).set({data:src.slice(i*chunk,(i+1)*chunk)})
     await index.doc(record.id).set({...record,parts})
    },
    read:async p=>{
     const pieces=await Promise.all(Array.from({length:p.parts},(_,i)=>part(p.id,i).get()))
     return pieces.map(d=>d.data().data).join('')
    }
   }
  }
 }
 const db=await connect()
 return {
  list:()=>query(db.transaction('index').objectStore('index').getAll()),
  save:(record,src)=>add(db,record,src),
  read:p=>query(db.transaction('images').objectStore('images').get(p.id))
 }
}
function weather(record){return seasons[record.season]+(record.night?'夜':'日')}
function date(ms){const d=new Date(ms);return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,'0')).join('.')}
export async function createAlbum({spots,visited,icon,travel,shoot,count,clear}){
 let db,photos=[],current,history=[],generation=0
 const ram=new Map()
 try{
  db=await photoStore()
  photos=await db.list()
  photos.sort((a,b)=>b.time-a.time)
  for(const p of photos)if(spots[p.spot]?.[0]===p.place)visited.add(p.spot)
 }catch{db=null}
 count()
 function show(){
  clear()
  $('total').textContent=visited.size+' / '+spots.length
  $('albumHint').textContent=(visited.size===spots.length?'已集齐校园印章！':'点空位前往打卡，点照片可翻看原图。')+
   (db?' 照片保存在当前设备，重要照片请另存。':' 存储不可用，离开游戏前请另存照片。')
  $('collection').replaceChildren()
  spots.forEach(([name],i)=>{
   const btn=document.createElement('button'),p=photos.find(v=>v.spot===i)
   btn.classList.toggle('done',!!p)
   btn.setAttribute('aria-label',(p?'查看合影，':'前往')+name)
   if(p){
    const img=document.createElement('img');img.src=p.thumb;img.alt=name
    btn.append(img)
   }else btn.innerHTML='<i>'+icon('camera')+'</i>'
   btn.insertAdjacentHTML('beforeend','<b>'+String(i+1).padStart(2,'0')+'</b><span>'+name+icon(p?'check':'go')+'</span>')
   btn.onclick=()=>{
    if(!p){$('album').close();travel(i);return}
    history=photos.filter(v=>v.spot===i)
    display(p,true)
   }
   $('collection').append(btn)
  })
  $('album').showModal();$('album').scrollTop=0
 }
 async function display(p,review=false,src=null){
  const token=++generation
  current=p
  $('photoTitle').textContent=review?'打卡相册':visited.size===spots.length?'校园印章已集齐！':'打卡成功'
  $('caption').firstElementChild.textContent=p.place
  $('caption').lastElementChild.textContent=weather(p)+'　·　'+date(p.time)
  $('retake').hidden=review
  $('another').hidden=review
  $('history').hidden=!review||history.length<2
  $('history').querySelector('span').textContent=1+history.indexOf(p)+' / '+history.length
  $('storage').textContent=''
  $('photo').alt='灭建国与'+p.place+'的'+weather(p)+'合影'
  $('photo').src=src||p.thumb
  $('save').disabled=!src
  $('postcard').showModal()
  $('postcard').scrollTop=0
  if(!src){
   try{
    src=ram.get(p.id)?.src||await db.read(p)
    if(token!==generation)return
    if(!src)throw Error('missing')
    $('photo').src=src
    $('save').disabled=false
   }catch{$('storage').textContent='无法读取原图，请检查本地存储。'}
  }
  if(ram.has(p.id))$('storage').textContent=ram.get(p.id).pending?'正在写入相册…':'本地存储不可用，这张照片只保留到关闭游戏，请及时保存。'
 }
 async function capture(canvas,spot,season,night,pose){
  const time=Date.now(),place=spots[spot][0]
  const small=document.createElement('canvas')
  small.width=344;small.height=215
  const g=small.getContext('2d')
  g.imageSmoothingQuality='high'
  g.drawImage(canvas,0,0,344,215)
  const record={id:time+'-'+Math.random().toString(36).slice(2),time,place,spot,season,night,pose,thumb:small.toDataURL('image/jpeg',.85)}
  const src=canvas.toDataURL('image/png')
  photos.unshift(record)
  visited.add(spot)
  count()
  display(record,false,src)
  ram.set(record.id,{src,pending:true})
  $('storage').textContent='正在写入相册…'
  try{
   await db.save(record,src)
   ram.delete(record.id)
   if(current===record)$('storage').textContent=''
  }
  catch{
   ram.get(record.id).pending=false
   if(current===record)$('storage').textContent='本地存储不可用，这张照片只保留到关闭游戏，请及时保存。'
  }
 }
 function move(n){display(history[(history.indexOf(current)+n+history.length)%history.length],true)}
 $('older').onclick=()=>move(-1)
 $('newer').onclick=()=>move(1)
 $('save').onclick=()=>download($('photo').src,current.place+'-'+weather(current))
 $('retake').onclick=()=>{const p=current;$('postcard').close();shoot(p.pose===1?2:1)}
 $('another').onclick=()=>{
  $('postcard').close()
  for(let j=1;j<=spots.length;j++){
   const next=(current.spot+j)%spots.length
   if(!visited.has(next)){travel(next);return}
  }
  show()
 }
 return {show,capture}
}
export async function download(data,label){
 const filename='灭建国游郑科-'+label+'-'+Date.now()+'.png'
 if(window.claude?.use){
  try{
   const downloads=await window.claude.use('downloads')
   if(downloads){
    const binary=atob(data.split(',')[1])
    const bytes=new Uint8Array(binary.length)
    for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
    await downloads.save({filename,data:bytes})
    return
   }
  }catch(e){
   if(e.code!=='declined')$('storage').textContent='未能导出照片，请打开独立窗口后重试。'
   return
  }
 }
 const link=document.createElement('a')
 link.download=filename
 link.href=data;link.click()
}
