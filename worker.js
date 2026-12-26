onmessage=async({data:{file,opt,preview,zip}})=>{
 let image
 try{
  if(zip){
   importScripts('fflate.js')
   const chunks=[]
   const archive=new fflate.Zip((error,bytes)=>{if(error)throw error;chunks.push(new Blob([bytes]))})
   for(const file of zip){
    const entry=new fflate.ZipPassThrough(file.name)
    archive.add(entry)
    entry.push(new Uint8Array(await file.arrayBuffer()),true)
   }
   archive.end()
   return postMessage({blob:new Blob(chunks,{type:'application/zip'})})
  }
  image=await createImageBitmap(file)
  const scale=Math.min(1,(opt.edge||Infinity)/Math.max(image.width,image.height))
  const width=Math.max(1,Math.round(image.width*scale)),height=Math.max(1,Math.round(image.height*scale))
  const ratio=preview?Math.min(1,800/Math.max(width,height)):1
  const canvas=new OffscreenCanvas(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)))
  const ctx=canvas.getContext('2d')
  if(opt.format==='jpeg'){ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)}
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,0,0,canvas.width,canvas.height)
  image.close()
  if(opt.mark){
   const unit=Math.min(canvas.width,canvas.height)
   ctx.font='600 '+unit*.046+'px sans-serif'
   ctx.textAlign='right';ctx.fillStyle='rgba(255,255,255,.85)'
   ctx.shadowColor='#0009';ctx.shadowBlur=unit*.006
   ctx.fillText(opt.mark,canvas.width-unit*.05,canvas.height-unit*.05,canvas.width*.9)
  }
  const blob=await canvas.convertToBlob({type:'image/'+opt.format,quality:opt.quality/100})
  if(blob.type!=='image/'+opt.format)throw Error('不支持此格式')
  postMessage({blob,width,height})
 }catch(e){postMessage({error:e.message})}finally{image?.close()}
}
