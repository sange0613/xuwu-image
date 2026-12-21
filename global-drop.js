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
  const selector={random:'#background-upload',type:'input[aria-label="上传背景图"]'}[id]
  if(selector)return doc.querySelector(selector)
  return [...doc.querySelectorAll('input[type=file]')].find(input=>/image\//.test(input.accept||''))||doc.querySelector('input[type=file]')
 }
 function active(){return main?.querySelector('iframe:not(.off)')}
 function mount(frame){
  return
  const doc=frame.contentDocument
  if(!doc||doc.getElementById('xw-frame-drop'))return
  const hint=doc.createElement('div');hint.id='xw-frame-drop'
  hint.innerHTML='<strong>拖入图片</strong><small>'+(frame.id==='random'?'替换背景图':'拖到这里添加图片')+'</small>'
  const style=doc.createElement('style');style.textContent=`#xw-frame-drop{position:fixed;z-index:999;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,68%);min-height:150px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:7px;border:2px dashed #3185df;border-radius:18px;background:#edf6ffea;color:#1266dc;pointer-events:none;font:14px system-ui;opacity:.96}#xw-frame-drop strong{font-size:22px}#xw-frame-drop small{font-size:13px}@media(max-width:600px){#xw-frame-drop{width:72%;min-height:120px}#xw-frame-drop strong{font-size:18px}}`
  doc.head.append(style);doc.body.append(hint)
  const update=()=>{hint.style.display=doc.querySelector('img,canvas')?'none':'flex'}
  update();new MutationObserver(update).observe(doc.body,{childList:true,subtree:true})
  doc.addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files')){e.preventDefault();hint.style.display='flex'}},true)
  doc.addEventListener('dragleave',()=>update(),true)
  // The parent page handles the actual drop. Keeping only the visual hint here
  // avoids forwarding the same browser drop twice when it crosses the iframe.
 }
 function send(files,target=active()){
  const batch=imageFiles(files),frame=target,input=inputFor(frame)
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
 document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')mount(e.target)},true)
 document.querySelectorAll('iframe').forEach(mount)
 window.addEventListener('xw-toast',e=>{let n=document.getElementById('toast');if(n){n.textContent=e.detail;clearTimeout(n._timer);n._timer=setTimeout(()=>n.textContent='',2800)}})
})()
