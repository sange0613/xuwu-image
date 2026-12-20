;(()=>{
 const button=document.createElement('button')
 button.id='flow';button.textContent='批量';button.title='批量处理与导出设置'
 document.querySelector('#media').after(button)
 const dialog=document.createElement('dialog')
 dialog.id='tasks'
 dialog.innerHTML=`<div id="quick"><strong>批量处理</strong><button id="dismiss" aria-label="关闭">✕</button></div>
 <section data-part="batch">
 <input type="file" multiple accept="image/*" hidden>
 <div><button id="choose">选择图片</button><small id="summary">也可从素材库多选</small></div>
 <img hidden alt="第一张图片预览"><small id="dimensions"></small>
 <form>
 <label>格式<select name="format"><option value="jpeg">JPG · 白底</option><option value="webp">WebP</option><option value="png">PNG</option></select></label>
 <label>质量（1–100）<input name="quality" type="number" min="1" max="100" value="85" required></label>
 <label>最长边（像素）<input name="edge" type="number" min="1" max="30000" placeholder="原尺寸"></label>
 <label>文件名前缀<input name="prefix" maxlength="60" placeholder="留空用原名编号"></label>
 <label>右下角水印<input name="mark" maxlength="100" placeholder="留空不添加"></label>
 <button id="run">开始导出</button></form>
 <div><button id="repeat">换图并重复上次操作</button><button id="cancel" hidden>停止</button></div>
 <progress value="0" max="1"></progress><p id="report" role="status">可关闭面板继续编辑，处理期间请保持网页打开。</p>
 </section><section data-part="draft">
 <div><button id="restore">恢复上次草稿</button><button id="erase">删除草稿</button></div>
 <small id="draft">自动保存在当前浏览器，刷新后可恢复。PDF、彩平图、随机封面使用工具内的草稿或历史。</small>
 </section><section data-part="settings">
 <div><button id="folder">选择总目录</button><button id="forget" hidden>恢复下载</button></div>
 <small id="location"></small>
 <div><button id="install">安装到桌面</button><button id="cache">离线缓存 · 约 215 MB</button></div><small id="offline"></small></section>`
 document.body.append(dialog)
 const $=s=>dialog.querySelector(s),form=$('form'),input=$('[type=file]'),preview=$('img'),report=$('#report')
 const show=(part='batch')=>{
  for(const section of dialog.querySelectorAll('[data-part]'))section.hidden=section.dataset.part!==part
  $('#quick strong').textContent={batch:'批量处理',draft:'草稿管理',settings:'导出目录与离线'}[part]
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 window.xwSection=show
 $('#dismiss').onclick=()=>dialog.close()
 let folder,busy=false,files=[],repeat=false,stop=false,previewURL,viewer,install
 const editor=()=>main.querySelector('iframe:not(.off)').contentWindow
 $('#restore').onclick=async()=>{
  const win=editor()
  if(!win.xwRestore){$('#draft').textContent='请使用当前工具内的历史或恢复入口';return}
  if(!confirm('用上次打开时保留的草稿替换当前编辑内容？'))return
  try{
   if(await win.xwRestore()){dialog.close();$('#draft').textContent='已恢复'}
   else $('#draft').textContent='没有上次草稿'
  }catch{$('#draft').textContent='草稿恢复失败'}
 }
 $('#erase').onclick=async()=>{
  if(!editor().xwDropDraft){$('#draft').textContent='请在当前工具内管理草稿';return}
  if(confirm('删除当前工具的自动草稿？继续编辑会重新保存。')){
   await editor().xwDropDraft();$('#draft').textContent='已删除'
  }
 }
 const key='xw.flow.v1'
 function previous(){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
 }
 function load(){
  const last=previous()
  if(last)for(const field of form.elements)if(field.name)field.value=last[field.name]||''
  $('#repeat').disabled=!last||busy
  form.elements.quality.disabled=form.elements.format.value==='png'
 }
 load()
 const options=()=>Object.fromEntries(Array.from(form.elements).filter(x=>x.name).map(x=>[x.name,x.value.trim()]))
 function worker(data,view=false){
  return new Promise((resolve,reject)=>{
   const w=new Worker('./worker.js')
   if(view)viewer=w
   w.onmessage=({data})=>{w.terminate();data.error?reject(Error(data.error)):resolve(data)}
   w.onerror=()=>{w.terminate();reject(Error('处理线程不可用'))}
   w.postMessage(data)
  })
 }
 let delay
 function draw(){
  clearTimeout(delay);viewer?.terminate();URL.revokeObjectURL(previewURL)
  preview.hidden=true;$('#dimensions').textContent=''
  form.elements.quality.disabled=form.elements.format.value==='png'
  if(!files.length||!dialog.open||busy)return
  delay=setTimeout(async()=>{
   try{
    const {blob,width,height}=await worker({file:files[0],opt:options(),preview:true},true)
    preview.src=previewURL=URL.createObjectURL(blob);preview.hidden=false
    $('#dimensions').textContent='首图预览 · 成品 '+width+' × '+height
   }catch{$('#dimensions').textContent='无法预览首图'}
  },200)
 }
 form.oninput=draw;dialog.onclose=draw;button.onclick=()=>{
  show();dialog.scrollTop=0;draw()
  if(editor().xwDraftFailure)$('#draft').textContent='草稿存储失败，请检查浏览器可用空间'
 }
 window.xwBatch=batch=>{
  show();dialog.scrollTop=0
  if(busy){report.textContent='正在处理，请稍后再添加';return}
  files=Array.from(batch).filter(f=>f.type.startsWith('image/'))
  $('#summary').textContent='已选 '+files.length+' 张'
  draw()
 }
 $('#choose').onclick=()=>{repeat=false;input.click()}
 $('#repeat').onclick=()=>{repeat=true;input.click()}
 input.onchange=()=>{if(input.files.length){window.xwBatch(input.files);if(repeat){load();form.requestSubmit()}}input.value=''}
 $('#cancel').onclick=()=>{stop=true;$('#cancel').disabled=true}
 function locationText(){
  $('#forget').hidden=!folder
  $('#location').textContent=folder?'保存到 · '+folder.name+' / 工具名称 · 同名自动编号':'默认使用浏览器下载，多图批量导出为 ZIP'
  window.xwSave=folder?save:null
 }
 locationText()
 let remembered
 const folderDB=new Promise((resolve,reject)=>{
  const req=indexedDB.open('xw-output-v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('paths')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 }).catch(()=>null)
 async function retain(value){
  const db=await folderDB
  if(!db)return
  const store=db.transaction('paths','readwrite').objectStore('paths')
  if(value)store.put(value,'root');else store.delete('root')
 }
 folderDB.then(db=>{
  if(!db)return
  const read=db.transaction('paths').objectStore('paths').get('root')
  read.onsuccess=async()=>{
   const handle=read.result
   if(!handle||folder||!handle.queryPermission)return
   if(await handle.queryPermission({mode:'readwrite'})==='granted'){folder=handle;locationText()}
   else{
    remembered=handle
    $('#folder').textContent='重新授权 '+handle.name
    $('#forget').hidden=false
   }
  }
 })
 $('#forget').onclick=()=>{folder=remembered=null;retain(null);$('#folder').textContent='选择总目录';locationText()}
 $('#folder').onclick=async()=>{
  if(!window.showDirectoryPicker){$('#location').textContent='请使用桌面 Chrome 或 Edge 选择目录';return}
  try{
   if(remembered&&await remembered.requestPermission({mode:'readwrite'})==='granted'){
    folder=remembered;remembered=null;$('#folder').textContent='选择总目录';locationText();return
   }
   folder=await showDirectoryPicker({mode:'readwrite',id:'xwoutput'});remembered=null;retain(folder);locationText()}
  catch(e){if(e.name!=='AbortError')$('#location').textContent='目录授权失败，请重选'}
 }
 const clean=s=>s.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').replace(/[. ]+$/,'')||'图片'
 async function save(blob,name,id,root=folder){
  const category=id==='case'?'案例出图':tools.find(t=>t[0]===id)?.[1]||'批量处理'
  const write=async()=>{
   const dir=await root.getDirectoryHandle(category,{create:true})
   const ext=name.match(/\.[^.]+$/)?.[0]||''
   let n=0,file=clean(name)
   while(true){
    try{await dir.getFileHandle(file)}catch(e){if(e.name==='NotFoundError')break;throw e}
    file=clean(name.slice(0,name.length-ext.length))+' ('+(++n)+')'+ext
   }
   const handle=await dir.getFileHandle(file,{create:true})
   const out=await handle.createWritable()
   try{await out.write(blob);await out.close()}catch(e){await out.abort().catch(()=>{});throw e}
   if(id!=='batch'&&id!=='case')window.xwSaved(blob,file,id,category)
  }
  return navigator.locks.request('xw-folder-write',write)
 }
 function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  window.xwRecord(blob,name,'batch')
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(busy)return
  if(!files.length){report.textContent='请先选择图片';return}
  const opt=options(),root=folder,start=performance.now(),out=[],errors=[]
  try{localStorage.setItem(key,JSON.stringify(opt))}catch{}
  busy=true;stop=false;draw()
  for(const el of dialog.querySelectorAll('input,select,#run,#choose,#repeat,#folder,#forget'))el.disabled=true
  $('#cancel').hidden=false;$('#cancel').disabled=false
  let next=0,done=0,success=0
  const progress=$('progress');progress.max=files.length
  function tick(){
   progress.value=done;button.textContent=done+'/'+files.length
   report.textContent='已处理 '+done+' / '+files.length+' · '+((performance.now()-start)/1000).toFixed(1)+' 秒'
  }
  tick()
  async function loop(){
   while(!stop&&next<files.length){
    const i=next++,file=files[i]
    try{
     const {blob}=await worker({file,opt})
     const name=clean(opt.prefix||file.name.replace(/\.[^.]+$/,''))+'_'+String(i+1).padStart(3,'0')+'.'+(opt.format==='jpeg'?'jpg':opt.format)
     if(root)await save(blob,name,'batch',root)
     else out[i]=new File([blob],name,{type:blob.type})
     success++
    }catch(err){errors.push(file.name+' '+err.message)}
    done++;tick()
   }
  }
  try{
   await Promise.all(Array.from({length:Math.min(2,navigator.hardwareConcurrency||1)},loop))
   const zip=out.filter(Boolean)
   if(zip.length===1)download(zip[0],zip[0].name)
   if(zip.length>1){report.textContent='正在打包…';download((await worker({zip})).blob,'批量处理.zip')}
   report.textContent=(stop?'已停止 · ':'')+(root?'已保存 ':'已请求下载 ')+success+' 张 · '+((performance.now()-start)/1000).toFixed(1)+' 秒 '+errors.join('，')
  }catch(err){report.textContent='打包失败，请选择总目录重试 '+err.message}
  finally{
   busy=false;button.textContent=errors.length||!report.textContent.includes(' 张 · ')?'需检查':'批量 ✓'
   for(const el of dialog.querySelectorAll('input,select,#run,#choose,#repeat,#folder,#forget'))el.disabled=false
   $('#cancel').hidden=true;load()
  }
 }
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e})
 $('#install').onclick=async()=>{
  if(install){await install.prompt();install=null}
  else $('#offline').textContent='请从 Chrome 或 Edge 菜单中选择「安装」或「将网页安装为应用」。'
 }
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').catch(()=>$('#offline').textContent='离线服务注册失败')
  $('#cache').onclick=async()=>{
   const b=$('#cache');b.disabled=true
   $('#offline').textContent='正在准备离线资源…'
   const channel=new MessageChannel()
   channel.port1.onmessage=({data})=>{$('#offline').textContent=data.text;if(data.done)b.disabled=false}
   ;(await navigator.serviceWorker.ready).active.postMessage('cache',[channel.port2])
  }
 }else $('#cache').disabled=true
})()
