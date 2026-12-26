;(()=>{
 const open=document.createElement('button')
 open.id='media'; open.title='共享素材';open.setAttribute('aria-label','共享素材')
 open.innerHTML=icon('M3 5h18v14H3zM3 16l6-6 5 5 3-3 4 4M15 9h.1')+'<span>素材</span>'
 document.querySelector('#recent').before(open)
 const panel=document.createElement('dialog')
 panel.id='library'
 panel.setAttribute('aria-label','共享素材')
 panel.innerHTML='<div><strong>共享素材</strong><button data-add>添加图片</button><button data-clear>清空</button><button aria-label="关闭">✕</button></div><p>原图和导出图片仅存此浏览器，自动恢复最近 20 张，合计最多 128 MB。</p><input hidden multiple type="file" accept="image/*"><section></section><p role="status"></p>'
 document.body.append(panel)
 const grid=panel.querySelector('section'), picker=panel.querySelector('input'),status=panel.querySelector('[role=status]')
 const items=[],limit=128*1024*1024
 let db,urls=[],timer
 const notify=message=>{
  if(panel.open){status.textContent=message;return}
  let node=document.getElementById('media-note')
  if(!node){node=document.createElement('output');node.id='media-note';document.body.append(node)}
  node.textContent=message;clearTimeout(timer);timer=setTimeout(()=>node.remove(),3500)
 }
 const selected=new Set()
 const multi=document.createElement('div')
 multi.innerHTML='<button>全选</button><select aria-label="多选目标"></select><button>发送所选</button><button>批量处理</button>'
 grid.before(multi)
 const dest=multi.querySelector('select')
 tools.forEach(([id,name])=>{if(['collage','compress','pdf','watermark'].includes(id))dest.add(new Option('发到'+name,id))})
 multi.firstChild.onclick=()=>{if(selected.size===items.length)selected.clear();else items.forEach(f=>selected.add(f));draw()}
 multi.children[2].onclick=()=>send(tools.findIndex(t=>t[0]===dest.value),Array.from(selected))
 multi.lastChild.onclick=()=>{if(!selected.size)return notify('请先选择图片');panel.close();window.xwBatch(Array.from(selected))}
 const cases=document.createElement('button')
 cases.textContent='生成案例'
 cases.onclick=()=>{if(!selected.size)return notify('请先选择图片');panel.close();window.xwCase([...selected])}
 multi.append(cases)
 function draw(){
  for(const f of selected)if(!items.includes(f))selected.delete(f)
  multi.firstChild.textContent=selected.size&&selected.size===items.length?'取消':'全选'
  multi.children[2].textContent='发送所选 '+selected.size
  urls.forEach(url=>URL.revokeObjectURL(url));urls=[]
  grid.replaceChildren()
  if(!panel.open)return
  if(!items.length)grid.textContent='添加图片，或将图片拖到顶部工具名称上。'
  for(const file of items){
   const row=document.createElement('section')
   row.innerHTML='<img loading="lazy" alt=""><section><span></span><select aria-label="目标工具"></select><button>发送</button></section><button aria-label="移除">✕</button>'
   const url=URL.createObjectURL(file);urls.push(url);row.firstChild.src=url
   row.firstChild.decoding='async'
   const label=row.querySelector('span');label.title=label.textContent=file.name
   const select=row.querySelector('select')
   tools.forEach(([id,name])=>select.add(new Option(name,id,false,!!document.querySelector('iframe#'+id+':not(.off)'))))
   row.querySelector('button').onclick=()=>send(select.selectedIndex,[file])
   row.lastChild.onclick=()=>{items.splice(items.indexOf(file),1);save();draw()}
   const check=document.createElement('input')
   check.type='checkbox';check.checked=selected.has(file);check.setAttribute('aria-label','选择 '+file.name)
   check.onchange=()=>{if(check.checked)selected.add(file);else selected.delete(file);draw()}
   row.prepend(check)
   grid.append(row)
  }
 }
 const unavailable=()=>{db=null;status.textContent='本机存储不可用，新素材仅本次有效。'}
 function save(){
  if(!db)return
  try{
   const tx=db.transaction('media','readwrite')
   tx.onabort=unavailable
   tx.objectStore('media').put(items,'files')
  }catch{unavailable()}
 }
 const restore=()=>new Promise(resolve=>{
  try{
   const req=indexedDB.open('xuwu-image-media-v1',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('media')
   req.onerror=()=>{unavailable();resolve()}
   req.onsuccess=()=>{
    db=req.result
    const read=db.transaction('media').objectStore('media').get('files')
    read.onsuccess=()=>{items.push(...read.result||[]);draw();resolve()}
    read.onerror=()=>{unavailable();resolve()}
   }
  }catch{unavailable();resolve()}
 })
 let pending
 function ready(){return pending??=restore()}
 const images=files=>Array.from(files||[]).filter(f=>f.size&&(/^image\//.test(f.type)||/\.(png|jpe?g|webp|bmp|avif|gif)$/i.test(f.name)))
 async function remember(files){
  const batch=images(files)
  if(!batch.length)return
  await ready()
  for(const f of batch){
   if(f.size>limit){notify('超过 128 MB，未加入共享素材');continue}
   const i=items.findIndex(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified)
   if(i>=0)items.splice(i,1)
   items.unshift(f)
   while(items.length>20||items.reduce((n,x)=>n+x.size,0)>limit)items.pop()
  }
  save();draw()
 }
 open.onclick=()=>{panel.showModal();ready();draw()}
 panel.onclose=draw
 panel.querySelector('[aria-label="关闭"]').onclick=()=>panel.close()
 panel.querySelector('[data-add]').onclick=()=>picker.click()
 picker.onchange=()=>{remember(picker.files);picker.value=''}
 panel.querySelector('[data-clear]').onclick=async()=>{await ready();if(items.length&&confirm('清空本浏览器的共享素材？')){items.length=0;save();draw()}}
 const record=window.xwRecord
 window.xwRecord=(blob,name,id)=>{
  record(blob,name,id)
  if(blob.size<=limit)remember([new File([blob],name,{type:blob.type})])
 }
 window.xwSaved=(blob,name,id,category)=>{
  notify('已保存 · '+category+' / '+name)
  if(blob.size<=limit)remember([new File([blob],name,{type:blob.type})])
 }
 let pendingPDF=false
 function fastPDF(d){
  if(pendingPDF)return
  const start=d.querySelector('.header-preview-button')
  if(!start||start.disabled)return notify('请先添加图片')
  pendingPDF=true
  start.click()
  const at=Date.now()
  function cancel(){clearInterval(timer);pendingPDF=false;d.removeEventListener('pointerdown',cancel,true);d.removeEventListener('keydown',cancel,true)}
  const timer=setInterval(()=>{
   const action=d.querySelector('.pdf-output button.primary')
   if(!d.querySelector('.preview-modal')||Date.now()-at>60000||d!==main.querySelector('iframe:not(.off)')?.contentDocument)return cancel()
   if(action&&!action.disabled){cancel();action.click()}
  },100)
  d.addEventListener('pointerdown',cancel,true)
  d.addEventListener('keydown',cancel,true)
 }
 function shortcuts(doc){
  doc.addEventListener('keydown',e=>{
   if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||document.querySelector('dialog[open]'))return
   const frame=main.querySelector('iframe:not(.off)'),d=frame?.contentDocument
   if(!d)return
   const selectors={collage:'.header-export',compress:'.primary-button',watermark:'header button.primary',pdf:'footer .primary',type:'.export-button',random:'#export',plan:'[aria-label="导出作品"]'}
   const key=e.key.toLowerCase()
   if(key==='s'){
    e.preventDefault();e.stopImmediatePropagation()
    if(e.repeat||e.isComposing||pendingPDF)return
    const modal=d.querySelector('dialog[open],.preview-modal,[role=dialog]:not([hidden])')
    if(frame.id==='pdf'&&!modal&&!d.querySelector('.pdf-output'))return fastPDF(d)
    const action=modal?modal.querySelector('.ratio-save,.pdf-output button.primary,.pdf-extract button.primary,.export-button'):d.querySelector(selectors[frame.id])
    if(modal&&!action)return notify('请先完成当前操作')
    if(action&&!action.disabled)action.click();else notify('请先准备好导出内容')
   }
   if(key==='z'&&!e.target.closest?.('input,textarea,[contenteditable=true]')){
    const undo=d.querySelector('[aria-label="撤销裁剪"],[aria-label="撤销"],#undo,[title^="撤销"]')
    if(undo||frame.contentWindow.xwUndo){e.preventDefault();e.stopImmediatePropagation();if(undo)undo.click();else frame.contentWindow.xwUndo()}
   }
  },true)
  doc.addEventListener('paste',e=>{
   const batch=images(e.clipboardData?.files)
   if(!batch.length||document.querySelector('dialog[open]')||e.isComposing)return
   const frame=main.querySelector('iframe:not(.off)')
   if(!frame||frame.contentDocument?.querySelector('dialog[open],.preview-modal,[role=dialog]:not([hidden])'))return
   if(e.clipboardData.getData('text/plain')&&e.target.closest?.('input,textarea,[contenteditable=true]'))return
   e.preventDefault();e.stopImmediatePropagation()
   send(tools.findIndex(t=>t[0]===frame.id),batch,true)
  },true)
 }
 shortcuts(document)
 const linked=new WeakSet()
 function watch(frame){
  const doc=frame.contentDocument
  if(!doc||linked.has(doc))return
  linked.add(doc);shortcuts(doc)
  doc.addEventListener('change',e=>{if(e.target.type==='file')remember(e.target.files)},true)
  for(const event of ['drop'])doc.addEventListener(event,e=>remember((e.dataTransfer||e.clipboardData)?.files),true)
 }
 document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')watch(e.target)},true)
 document.querySelectorAll('iframe').forEach(watch)
 async function send(index,files,paste=false){
  const [id,name]=tools[index]
  if(!files.length)return notify('请选择图片')
  if(!paste)nav.children[index].click()
  const frame=document.getElementById(id)
  const selector=({type:'.background-image-upload input',random:paste?'#background-upload':'#upload',plan:'input[accept*="application/pdf"]'})[id]||'input[type=file]'
  for(let i=0;i<150;i++){
   if(paste&&frame.classList.contains('off'))return
   const doc=frame.contentDocument,input=doc?.querySelector(selector)
   if(input&&!input.disabled&&(id!=='random'||doc.body.hasAttribute('data-ready'))){
    if(paste&&id==='compress')files=files.map((f,i)=>new File([f],f.name||'截图-'+Date.now()+'-'+i+'.png',{type:f.type,lastModified:Date.now()+i}))
    if(!input.multiple&&files.length>1)return notify(name+' 每次只能接收一张图')
    watch(frame)
    const dt=new DataTransfer()
    files.forEach(f=>dt.items.add(f))
    input.files=dt.files
    input.dispatchEvent(new frame.contentWindow.Event('change',{bubbles:true}))
    panel.close();notify('已发送到'+name+' · '+files.length+' 张')
    return
   }
   await new Promise(resolve=>setTimeout(resolve,100))
  }
  notify('请等待工具就绪后重试')
 }
 Array.from(nav.children).forEach((btn,index)=>{
  btn.ondragover=e=>{e.preventDefault();btn.classList.add('receiving')}
  btn.ondragleave=()=>btn.classList.remove('receiving')
  btn.ondrop=e=>{e.preventDefault();btn.classList.remove('receiving');send(index,images(e.dataTransfer.files))}
  btn.addEventListener('pointerenter',()=>{
   const id=tools[index][0]
   if(document.getElementById(id)||navigator.connection?.saveData)return
   const link=document.createElement('link')
   link.rel='prefetch';link.href='./apps/'+id+'/index.html';document.head.append(link)
  },{once:true})
 })
})()
