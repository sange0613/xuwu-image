(()=>{
 const toggle=document.createElement('button')
 toggle.id='night'
 document.querySelector('#recent').before(toggle)
 let dashboard
 try {
  if(parent!==window && parent.location.pathname.startsWith('/project-checkin-dashboard/'))
   dashboard=parent.document.documentElement
 } catch { /* Cross-origin embeds use their own theme. */ }
 const system=matchMedia('(prefers-color-scheme: dark)')
 let saved
 try { saved=localStorage.getItem('xw.appearance') } catch {}
 let dark=dashboard?.dataset.theme ? dashboard.dataset.theme==='dark' : saved ? saved==='dark' : system.matches
 const exclude='.preview-canvas,.page-canvas,.paper-frame,.mini-page,.page-thumb-preview,.canvas-frame:not(.is-empty),.color-swatch,.swatch,.palette,.palette-card,[style*="background-color"],canvas,img,video'
 function theme(frame){
  const doc=frame.contentDocument
  if(!doc?.body)return
  const root=doc.documentElement
  root.dataset.xwTool=frame.id
  root.toggleAttribute('data-night',dark)
  if(!doc.getElementById('ui-common')){
   const link=doc.createElement('link')
   link.id='ui-common';link.rel='stylesheet';link.href=new URL('./ui.css?v=2',location.href).href
   doc.head.append(link)
  }
  if(frame.id!=='plan' && !root.hasAttribute('data-title-ready')){
   root.setAttribute('data-title-ready','')
   const setTitle=()=>{
    const title=doc.querySelector('header .brand,header .identity,header.topbar>h1')
    if(!title)return false
    title.classList.add('ui-title')
    title.dataset.label=frame.title
    title.setAttribute('aria-label',frame.title)
    return true
   }
   if(!setTitle()){
    const observer=new MutationObserver(()=>{if(setTitle())observer.disconnect()})
    observer.observe(doc.body,{childList:true,subtree:true})
   }
  }
  if(frame.id==='random'){
   doc.documentElement.dataset.theme=dark?'dark':'light'
   const native=doc.querySelector('#theme-toggle')
   if(native)native.hidden=true
   if(!doc.getElementById('xw-random-theme')){
    const style=doc.createElement('style')
    style.id='xw-random-theme'
    style.textContent=`
     html:root[data-theme=dark]{background:#181816;--paper:#222220;--stage:#181816;--text:#ecece7;--line:#3c3c38;--border:#464641;--muted:#aaa9a3;--xw:#595954;--accent:#555550}
     html[data-theme=dark] :is(body,.topbar,.rail,.workspace-nav,dialog,.candidate-footer,#image-dialog){background:#222220}
     html[data-theme=dark] :is(button,.upload,select,textarea,input[type=text],input[type=search],.template-card,.gallery-card,.candidate-card){background:#30302d;color:#ecece7;border-color:#464641}
     html[data-theme=dark] :is(button:hover,.upload:hover,.template-card.selected,#recolor-current,#fold-compose){background:#41413d;color:#fff;border-color:#777771}
     html[data-theme=dark] #random-style{background:#ecece7;color:#222220}
    `
    doc.head.append(style)
   }
   return
  }
  let sheet=doc.getElementById('xw-dark')
  if(sheet){sheet.disabled=!dark;return}
  if(!dark)return
  const rules=[]
  const props=['background-color','color','border-top-color','border-bottom-color','border-left-color','border-right-color','box-shadow','background-image','outline-color']
  function convert(prop,v){
   if(prop==='box-shadow'&&v!=='none')return 'none'
   if(prop==='background-image'&&/gradient/.test(v)&&!v.includes('url('))return 'none'
   if(v.startsWith('var(')){
    if(/--(muted|secondary|tertiary|gray)/.test(v))return '#aaa9a3'
    if(/--(line|border)/.test(v))return '#3c3c38'
    if(/--(text|ink|fg|black)/.test(v))return '#ecece7'
    if(/--(white|panel|surface|workspace|canvas|paper|stage)/.test(v))return '#222220'
   }
   const m=v.match(/^rgba?\((\d+), (\d+), (\d+)(?:, ([.\d]+))?\)$/)
   if(!m||Number(m[4])<.18)return
   const rgb=m.slice(1,4).map(Number),hi=Math.max(...rgb),lo=Math.min(...rgb)
   if(prop==='color'){
    if(hi-lo<86&&hi<213)return hi<95?'#ecece7':'#b5b5ae'
    if(hi-lo>86&&rgb[2]>rgb[0]+60&&lo<130)return '#deded8'
   }
   if(prop==='background-color'){
    if(hi-lo<32&&lo>202)return lo>249?'#222220':'#2c2c29'
    if(lo>166&&hi>224)return '#393935'
   }
   if((prop.startsWith('border')||prop==='outline-color')&&lo>145)return '#41413d'
  }
  function processRules(items){
   for(const r of items){
    if(r.type===4||r.type===12){rules.push(r.cssText.split('{')[0]+'{');processRules(r.cssRules);rules.push('}');continue}
    if(r.type!==1||r.selectorText.includes('::'))continue
    const changes=[]
    for(const prop of props){
     const val=r.style.getPropertyValue(prop)
     if(!val)continue
     const mapped=convert(prop,val)
     if(mapped)changes.push(prop+':'+mapped)
    }
    if(changes.length)rules.push(':is('+r.selectorText+'):where(:not('+exclude+',:is('+exclude+') *)){'+changes.join(';')+'}')
   }
  }
  for(const css of doc.styleSheets){try{if(css.ownerNode?.id!=='ui-common')processRules(css.cssRules)}catch{}}
  sheet=doc.createElement('style')
  sheet.id='xw-dark'
  sheet.textContent=rules.join('\n')+`
   :root{color-scheme:dark;--xw:#555550;--line:#3c3c38;--border:#3c3c38;--muted:#aaa9a3;--panel:#222220;--accent-soft:#353532;--selected:#454540}
   html body,html .app-shell,html .web-app,html .workspace,html .preview-zone,html .preview-stage,html .canvas-wrap,html .preview-workspace,html .preview{background:#181816!important;color:#ecece7}
   html header:is(.topbar,.toolbar,.app-header),html .photo-rail,html .panel,html .inspector,html .editor-panel,html .sidebar,html .control-panel,html .queue-panel,html .statusbar,html .actions,html dialog{background:#222220!important;color:#ecece7!important;border-color:#3c3c38!important}
   html .preview-canvas,html .page-canvas,html .paper-frame,html .mini-page,html .page-thumb-preview{color-scheme:light;color:#202124}
   html .canvas-empty{color:#aaa9a3}
   html :is(input:not([type=color],[type=range],[type=checkbox],[type=radio]),textarea,select){color:#ecece7;background-color:#30302d;border-color:#464641}
   html button:is(.primary,.primary-button,.header-export,.export-button,.header-preview-button){color:#222220!important;background:#ecece7!important;border-color:transparent!important}
   html button:is(.active,.selected,[aria-pressed=true]):not([style],.swatch,.color-swatch,.palette-card){background-color:#373733;color:#f4f4ef;border-color:#777771}
   html button:disabled{opacity:.52}
   html button:not(:disabled):hover{border-color:#898982}
   html .web-app:before,html .web-app:after{display:none}
  `
  doc.head.append(sheet)
 }
 function update(){
  document.documentElement.classList.toggle('night',dark)
  toggle.title=dark?'切换浅色模式':'切换深色模式'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.setAttribute('aria-pressed',String(dark))
  toggle.innerHTML=icon(dark?'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0':'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z')
  document.querySelectorAll('iframe').forEach(theme)
 }
 toggle.onclick=()=>{
  dark=!dark
  if(!dashboard){
   saved=dark?'dark':'light'
   try {localStorage.setItem('xw.appearance',saved)} catch {}
  }
  update()
 }
 if(dashboard){
  const observer=new MutationObserver(()=>{
   dark=dashboard.dataset.theme==='dark'
   update()
  })
  observer.observe(dashboard,{attributes:true,attributeFilter:['data-theme']})
  window.addEventListener('pagehide',()=>observer.disconnect(),{once:true})
 }else{
  system.addEventListener('change',()=>{if(!saved){dark=system.matches;update()}})
 }
 document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')theme(e.target)},true)
 // The cover editor loads large background photos long after its UI is ready.
 function prepareCover(){
  const frame=document.getElementById('random')
  if(!frame)return
  const timer=setInterval(()=>{
   const doc=frame.contentDocument
   if(!frame.isConnected || (doc?.body && doc.URL!=='about:blank' && doc.readyState!=='loading')){
    clearInterval(timer)
    if(frame.isConnected)theme(frame)
   }
  },100)
  setTimeout(()=>clearInterval(timer),15000)
  watch.disconnect()
 }
 const watch=new MutationObserver(prepareCover)
 watch.observe(document.querySelector('main'),{childList:true})
 prepareCover()
 update()
})()
