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
