(()=>{
 const toggle=document.createElement('button')
 toggle.id='night'
 document.querySelector('#recent').before(toggle)
 let dark=localStorage.getItem('xw.appearance')==='dark'
 const exclude='.preview-canvas,.page-canvas,.paper-frame,.mini-page,.page-thumb-preview,.canvas-frame:not(.is-empty),.color-swatch,.swatch,.palette,.palette-card,[style*="background-color"],canvas,img,video'
 function theme(frame){
  const doc=frame.contentDocument
  if(!doc?.body)return
  if(frame.id==='random'){
   doc.documentElement.dataset.theme=dark?'dark':'light'
   const native=doc.querySelector('#theme-toggle')
   if(native)native.hidden=true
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
    if(/--(muted|secondary|tertiary|gray)/.test(v))return '#a6b2c4'
    if(/--(line|border)/.test(v))return '#354052'
    if(/--(text|ink|fg|black)/.test(v))return '#e6ebf3'
    if(/--(white|panel|surface|workspace|canvas|paper|stage)/.test(v))return '#1b222e'
   }
   const m=v.match(/^rgba?\((\d+), (\d+), (\d+)(?:, ([.\d]+))?\)$/)
   if(!m||Number(m[4])<.18)return
   const rgb=m.slice(1,4).map(Number),hi=Math.max(...rgb),lo=Math.min(...rgb)
   if(prop==='color'){
    if(hi-lo<86&&hi<213)return hi<95?'#e6ebf3':'#afbbce'
    if(hi-lo>86&&rgb[2]>rgb[0]+60&&lo<130)return '#80baff'
   }
   if(prop==='background-color'){
    if(hi-lo<32&&lo>202)return lo>249?'#1b222e':'#242e3e'
    if(lo>166&&hi>224)return '#253d5d'
   }
   if((prop.startsWith('border')||prop==='outline-color')&&lo>145)return '#394458'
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
  for(const css of doc.styleSheets){try{processRules(css.cssRules)}catch{}}
  sheet=doc.createElement('style')
  sheet.id='xw-dark'
  sheet.textContent=rules.join('\n')+`
   :root{color-scheme:dark;--line:#354052;--border:#354052;--muted:#a7b2c6;--panel:#1b222e;--accent-soft:#253952;--selected:#244265}
   html body,html .app-shell,html .web-app,html .workspace,html .preview-zone,html .preview-stage,html .canvas-wrap,html .preview-workspace,html .preview{background:#10151e!important;color:#e6ebf3}
   html header:is(.topbar,.toolbar,.app-header),html .photo-rail,html .panel,html .inspector,html .editor-panel,html .sidebar,html .control-panel,html .queue-panel,html .statusbar,html .actions,html dialog{background:#1b222e!important;color:#e6ebf3!important;border-color:#354052!important}
   html .preview-canvas,html .page-canvas,html .paper-frame,html .mini-page,html .page-thumb-preview{color-scheme:light;color:#202124}
   html .canvas-empty{color:#667085}
   html :is(input:not([type=color],[type=range],[type=checkbox],[type=radio]),textarea,select){color:#e6ebf3;background-color:#252f3e;border-color:#3b485c}
   html button:is(.primary,.primary-button,.header-export,.export-button,.header-preview-button){color:white!important;background:#186dda!important}
   html button:is(.active,.selected,[aria-pressed=true]):not([style],.swatch,.color-swatch,.palette-card){background-color:#203e63;color:#abd1ff;border-color:#4389e2}
   html button:disabled{opacity:.52}
   html button:not(:disabled):hover{border-color:#5995eb}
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
 toggle.onclick=()=>{dark=!dark;localStorage.setItem('xw.appearance',dark?'dark':'light');update()}
 document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')theme(e.target)},true)
 update()
})()
