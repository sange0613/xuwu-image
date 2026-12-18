// Reuse existing export blobs without keeping decoded images alive.
const recentBlobs=new Map()
if(location.protocol.startsWith('http')&&typeof WeakRef==='function'){
 const create=URL.createObjectURL.bind(URL), revoke=URL.revokeObjectURL.bind(URL)
 URL.createObjectURL=object=>{
  const url=create(object)
  if(object instanceof Blob){
   if(recentBlobs.size>=64)recentBlobs.delete(recentBlobs.keys().next().value)
   recentBlobs.set(url,new WeakRef(object))
  }
  return url
 }
 URL.revokeObjectURL=url=>{recentBlobs.delete(url);revoke(url)}
}
window.xwDownload=function(a,known){
 if(!a.download||!a.getAttribute('href')||a.href==='data:,')throw Error('没有生成有效文件，请降低尺寸后重试')
 a.download=a.download.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-')
 known ??= recentBlobs.get(a.href)?.deref()
 const copy=known ? Promise.resolve(known) : fetch(a.href).then(r=>r.blob()).catch(()=>null)
 if(parent!==window&&parent.xwSave){
  const save=parent.xwSave,id=frameElement.id,name=a.download
  copy.then(async blob=>{
   if(!blob)return alert('导出读取失败，请重试')
   try{await save(blob,name,id)}catch{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob);link.download=name;link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    parent.xwRecord(blob,name,id)
    alert('目录保存失败，已改用浏览器下载，请检查下载记录')
   }
  })
  return
 }
 a.click()
 copy.then(blob=>{
 if(blob?.size&&parent!==window&&parent.xwRecord)parent.xwRecord(blob,a.download,window.frameElement.id)
 })
}
window.xwBlob=function(blob,name){
 if(!blob?.size)throw Error('导出文件为空')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a)
 try{xwDownload(a,blob)}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
}
;(()=>{
 if(!location.protocol.startsWith('http')||!frameElement)return
 const id=frameElement.id
 if(!['collage','type','compress','watermark'].includes(id))return
 let db,previous,current,apply,timer,pending,undoing=false
 const undo=[]
 const ready=new Promise((resolve,reject)=>{
  const req=indexedDB.open('xw-editor-drafts-v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('drafts')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   db=req.result
   const read=db.transaction('drafts').objectStore('drafts').get(id)
   read.onsuccess=()=>{previous=read.result;resolve()}
   read.onerror=()=>reject(read.error)
  }
 }).catch(()=>{window.xwDraftFailure=true})
 function flush(){
  if(!pending||!db)return
  try{
   const tx=db.transaction('drafts','readwrite')
   tx.onabort=()=>{window.xwDraftFailure=true}
   tx.objectStore('drafts').put(pending,id);pending=null
  }catch{window.xwDraftFailure=true}
 }
 window.addEventListener('pagehide',flush)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
 window.xwRestore=async()=>{
  await ready
  if(!previous||!apply)return false
  await apply(previous)
  return true
 }
 window.xwDropDraft=async()=>{
  await ready
  previous=pending=null;clearTimeout(timer)
  db.transaction('drafts','readwrite').objectStore('drafts').delete(id)
 }
 window.xwDraft=(data,restore,manualUndo)=>{
  apply=restore
  if(manualUndo)window.xwUndo=async()=>{
   if(!undo.length||undoing)return
   undoing=true
   try{await apply(undo.pop())}finally{setTimeout(()=>undoing=false,50)}
  }
  if(current){
   if(manualUndo&&!undoing){undo.push(current);if(undo.length>12)undo.shift()}
   pending=data;clearTimeout(timer);timer=setTimeout(()=>ready.then(flush),500)
  }
  current=data
 }
})()
