;(()=>{
 const main=document.querySelector('main')
 const overlay=document.createElement('div')
 overlay.id='global-drop'
 overlay.innerHTML='<strong>松开即可添加图片</strong><small>当前工具会直接接收这组图片</small>'
 document.body.append(overlay)
 const imageFiles=files=>Array.from(files||[]).filter(f=>f.type.startsWith('image/'))
 function inputFor(frame){
  const doc=frame?.contentDocument
  if(!doc)return null
  const id=frame.id
  const selector={random:'#upload',type:'input[aria-label="上传背景图"]'}[id]
  if(selector)return doc.querySelector(selector)
  return [...doc.querySelectorAll('input[type=file]')].find(input=>/image\//.test(input.accept||''))||doc.querySelector('input[type=file]')
 }
 function active(){return main?.querySelector('iframe:not(.off)')}
 function send(files){
  const batch=imageFiles(files),frame=active(),input=inputFor(frame)
  if(!batch.length||!input)return false
  if(!input.multiple&&batch.length>1){
   window.dispatchEvent(new CustomEvent('xw-toast',{detail:frame.id==='pdf'?'转 PDF 每页可以接收多张图片':'当前工具一次只接收一张图片'}))
   return false
  }
  const dt=new DataTransfer();batch.forEach(file=>dt.items.add(file))
  input.files=dt.files
  input.dispatchEvent(new frame.contentWindow.Event('change',{bubbles:true}))
  return true
 }
 let depth=0
 main.addEventListener('dragenter',e=>{if(imageFiles(e.dataTransfer?.files).length){e.preventDefault();depth++;overlay.classList.add('show')}})
 main.addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy';overlay.classList.add('show')}})
 main.addEventListener('dragleave',e=>{if(e.target===main||!main.contains(e.relatedTarget)){depth=0;overlay.classList.remove('show')}else depth=Math.max(0,depth-1)})
 main.addEventListener('drop',e=>{e.preventDefault();depth=0;overlay.classList.remove('show');send(e.dataTransfer.files)})
 window.addEventListener('xw-toast',e=>{let n=document.getElementById('toast');if(n){n.textContent=e.detail;clearTimeout(n._timer);n._timer=setTimeout(()=>n.textContent='',2800)}})
})()
