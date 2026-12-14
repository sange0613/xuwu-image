window.xwDownload=function(a){
 if(!a.download||!a.getAttribute('href')||a.href==='data:,')throw Error('没有生成有效文件，请降低尺寸后重试')
 a.download=a.download.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-')
 const copy=fetch(a.href).then(r=>r.blob()).catch(()=>null)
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
 try{xwDownload(a)}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
}
