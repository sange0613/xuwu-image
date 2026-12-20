window.xwArchive=(()=>{
 const keys=['xw.case.style','xw.case.brand','xw.flow.v1','xuwu.collage.presets.v1','watermark-settings-v1','zijian-brand-v1','zijian-saved-layout-records-v1','zijian-layout-library-sync-v1','zijian-editor-state-v1','cover-studio:theme','cover-studio:personal-templates','floor-plan-custom-name','xw.compression','xw.appearance','xuwu.last']
 const stores={'cover-studio-history':'history','original-page-pdf-studio':'projects','keyval-store':'keyval','xw-custom':'assets'}
 const open=name=>new Promise((resolve,reject)=>{
  const req=indexedDB.open(name,1)
  req.onupgradeneeded=()=>req.result.createObjectStore(stores[name])
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 async function transact(name,rows,replace=false){
  const db=await open(name)
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction(stores[name],rows?'readwrite':'readonly'),store=tx.objectStore(stores[name])
   tx.onabort=()=>reject(tx.error||Error('写入中断'))
   if(rows){
    if(replace){
     if(name==='keyval-store')store.delete('floor-plan-draft')
     else store.clear()
    }
    for(const [k,v] of rows)store.put(v,k)
    tx.oncomplete=()=>resolve()
   }else{
    const k=store.getAllKeys(),v=store.getAll()
    tx.oncomplete=()=>resolve(k.result.map((key,i)=>[key,v.result[i]]))
   }
  })}finally{db.close()}
 }
 async function snapshot(){
  const local=Object.fromEntries(keys.filter(k=>localStorage.getItem(k)!==null).map(k=>[k,localStorage.getItem(k)]))
  const db={}
  for(const name of Object.keys(stores))db[name]=await transact(name)
  db['keyval-store']=db['keyval-store'].filter(row=>row[0]==='floor-plan-draft')
  return {format:'xuwu-image',version:1,created:new Date().toISOString(),local,db}
 }
 async function encode(data){
  const blobs=[]
  const meta=JSON.stringify(data,(_,v)=>{
   if(v instanceof Blob){
    blobs.push(v)
    return {$xwBlob:blobs.length-1,size:v.size,type:v.type,name:v.name,modified:v.lastModified}
   }
   if(v instanceof ArrayBuffer||ArrayBuffer.isView(v))throw Error('暂不支持的附件类型')
   return v
  })
  const json=new TextEncoder().encode(meta)
  const bytes=new Blob(['XWIM1',new Uint32Array([json.length]),json,...blobs])
  return new Response(bytes.stream().pipeThrough(new CompressionStream('gzip'))).blob()
 }
 async function decode(file){
  const raw=await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).blob()
  if(await raw.slice(0,5).text()!=='XWIM1')throw Error('格式不符')
  let offset=9+new DataView(await raw.slice(5,9).arrayBuffer()).getUint32(0,true),index=0
  const data=JSON.parse(await raw.slice(9,offset).text(),(k,v)=>{
   if(['__proto__','constructor','prototype'].includes(k))throw Error('无效字段')
   if(v&&Object.hasOwn(v,'$xwBlob')){
    if(v.$xwBlob!==index++||!Number.isSafeInteger(v.size)||v.size<0)throw Error('无效附件')
    const blob=raw.slice(offset,offset+=v.size,v.type)
    return v.name!==undefined?new File([blob],v.name,{type:v.type,lastModified:v.modified}):blob
   }
   return v
  })
  if(offset!==raw.size||data.format!=='xuwu-image'||data.version!==1||!Number.isFinite(Date.parse(data.created)))throw Error('文件版本或长度不匹配')
  for(const [k,v] of Object.entries(data.local)){
   if(!keys.includes(k)||typeof v!=='string')throw Error('未知设置')
   if(!['xw.case.style','xw.case.brand','xuwu.last','xw.appearance','floor-plan-custom-name','cover-studio:theme'].includes(k))JSON.parse(v)
  }
  for(const name of Object.keys(stores)){
   const rows=data.db[name]
   if(!Array.isArray(rows)||rows.some(r=>!Array.isArray(r)||r.length!==2||typeof r[0]!=='string'))throw Error('缺少数据表')
  }
  if(data.db['keyval-store'].some(row=>row[0]!=='floor-plan-draft'))throw Error('草稿不兼容')
  return data
 }
 async function apply(data){
  const pointer=s=>{
   if(typeof s!=='string')return s
   const match=s.match(/^(?:https?:\/\/[^/]+|xuwu:\/\/editor)\/.*?\/public\/([^?#]+)$/)
   if(!match||match[1].includes('..'))return s
   return new URL('./apps/random/public/'+match[1],location.href).href
  }
  for(const [k,v] of data.db['cover-studio-history']){
   if(k==='current'&&Array.isArray(v?.assets))v.assets=v.assets.map(pointer)
   if(k.startsWith('template:')&&v){v.photo=pointer(v.photo);v.background=pointer(v.background)}
  }
  for(const name of Object.keys(stores))await transact(name,data.db[name],true)
  for(const key of keys)localStorage.removeItem(key)
  for(const [k,v] of Object.entries(data.local))localStorage.setItem(k,v)
 }
 function counts(data){
  const read=k=>JSON.parse(data.local[k]||'null')
  const entries=read('zijian-layout-library-sync-v1')?.entries
  return [read('xuwu.collage.presets.v1')?.length||0,entries?.length?entries.filter(e=>e.record&&!e.deleted).length:read('zijian-saved-layout-records-v1')?.length||0,read('cover-studio:personal-templates')?.length||0]
 }
 return {snapshot,encode,decode,apply,counts,transact}
})()
