;(()=>{
 const entry=document.createElement('button')
 entry.textContent='案例';entry.title='案例一键生成';entry.id='case-entry'
 document.querySelector('#flow').before(entry)
 const panel=document.createElement('dialog')
 panel.id='case-panel'
 panel.innerHTML=`<style>
 #case-entry{font-size:13px;padding:8px;font-weight:600}
 .focus #case-entry{display:none}
 @media(max-width:760px){body header{grid-template-columns:1fr repeat(7,auto)!important}}
 @media(max-width:380px){body header{grid-template-columns:repeat(7,auto)!important}}
 #case-panel{width:min(990px,96vw);max-height:92dvh;padding:22px}
 #case-panel section{min-width:0}
 #case-panel .layout{display:grid;grid-template-columns:228px 1fr;gap:22px;margin-top:16px}
 #case-panel label{display:block;margin:0 0 14px;font-size:13px}
 #case-panel :is(input,select,button){border-radius:8px;border:1px solid #8885;padding:9px;color:inherit;font:inherit;background:transparent}
 #case-panel :is(input,select){display:block;width:100%;margin-top:6px}
 #case-panel input[hidden]{display:none}
 #case-panel button:hover{background:#8882}
 #case-panel button:disabled{opacity:.5}
 #case-panel button.primary{background:#1266dc;color:white;width:100%;margin-top:10px}
 #case-panel .sheet{background:#8881;border-radius:12px;padding:14px;overflow:auto;max-height:65vh;display:grid;align-content:start;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
 #case-panel canvas{width:100%;display:block;box-shadow:0 2px 6px #0002}
 #case-panel figure{margin:0;font-size:12px}
 #case-panel figcaption{margin-top:7px}
 #case-panel .empty{grid-column:1/-1;padding:60px 12px;text-align:center;line-height:2}
 #case-panel p{line-height:1.65;overflow-wrap:anywhere}
 @media(max-width:720px){#case-panel .layout{grid-template-columns:1fr}#case-panel .sheet{grid-template-columns:1fr 1fr}#case-panel{padding:14px}}
 </style>
 <div><strong>案例一键生成</strong><button data-close aria-label="关闭">✕</button></div>
 <section class="layout"><section>
 <input type="file" accept="image/*" multiple hidden>
 <label>项目名称<input name="project" maxlength="40" placeholder="例如 湖畔私宅"></label>
 <label>项目副标题<input name="sub" maxlength="60" placeholder="城市 / 面积 / 年份"></label>
 <label>署名水印<input name="brand" maxlength="40" placeholder="工作室名称，可留空"></label>
 <label>封面主图<select name="hero"></select></label>
 <label>封面样式<select name="style"><option value="light">暖白 · 留白版</option><option value="full">全图 · 叠字版</option></select></label>
 <button data-pick>选择一组图片</button> <button data-clear>清空</button>
 <button class="primary" disabled>整套导出</button>
 <p role="status"></p>
 </section><section class="sheet"></section></section>`
 document.body.append(panel)
 const $=s=>panel.querySelector(s),sheet=$('.sheet'),picker=$('[type=file]'),hero=$('[name=hero]'),run=$('.primary'),status=$('p')
 let photos=[],jobs=[],generation=0,busy=false
 const field=name=>$(`[name="${name}"]`).value.trim()
 const note=()=>{status.textContent=photos.length?photos.length+' 张原图 · 共 '+jobs.length+' 张成品。统一为 1500 × 2000 JPG，内页按原比例完整展示。':'可直接拖入图片，或在素材库多选后生成。'}
 const reset=()=>{for(const p of photos)p.thumb.close();photos=[];jobs=[];sheet.replaceChildren();hero.replaceChildren();run.disabled=true}
 function empty(){
  sheet.innerHTML='<section class="empty">拖入一组空间照片<br><small>自动生成封面、每组最多四张的拼图和单图内页<br>所有处理都在本机完成</small></section>'
  note()
 }
 empty()
 function lock(flag){
  busy=flag
  for(const el of panel.querySelectorAll('input,select,button:not([data-close])'))el.disabled=flag
  run.disabled=flag||!jobs.length
 }
 window.xwCase=async files=>{
  if(!panel.open)panel.showModal()
  if(busy||!files?.length)return
  lock(true)
  const token=++generation
  reset()
  let skipped=0
  for(const file of files){
   status.textContent='正在读取 '+(photos.length+skipped+1)+' / '+files.length
   try{
    const img=await createImageBitmap(file)
    try{
     const k=Math.min(1,520/Math.max(img.width,img.height))
     const thumb=await createImageBitmap(img,{resizeWidth:Math.max(1,Math.round(img.width*k)),resizeHeight:Math.max(1,Math.round(img.height*k))})
     if(token!==generation){thumb.close();return}
     hero.add(new Option((photos.length+1)+' · '+file.name,String(photos.length)))
     photos.push({file,thumb})
    }finally{img.close()}
   }catch{skipped++}
  }
  if(token!==generation)return
  if(photos.length){
   jobs=[{kind:'封面',ids:[0]}]
   for(let i=0;i<photos.length;){
    const size=photos.length-i===5?3:4
    const ids=photos.slice(i,i+size).map((_,j)=>i+j)
    i+=size
    if(ids.length>1)jobs.push({kind:'拼图',ids})
   }
   photos.forEach((_,i)=>jobs.push({kind:'内页',ids:[i]}))
   render()
  }else empty()
  if(skipped)status.textContent+=' 跳过 '+skipped+' 张无法读取的文件。'
  lock(false)
 }
 $('[data-clear]').onclick=()=>{reset();empty()}
 entry.onclick=()=>window.xwCase()
 $('[data-close]').onclick=()=>panel.close()
 $('[data-pick]').onclick=()=>picker.click()
 picker.onchange=()=>{window.xwCase([...picker.files]);picker.value=''}
 panel.ondragover=e=>e.preventDefault()
 panel.ondrop=e=>{e.preventDefault();window.xwCase([...e.dataTransfer.files])}
 function draw(canvas,job,images,number){
  const c=canvas.getContext('2d')
  c.scale(canvas.width/1500,canvas.width/1500)
  c.fillStyle='#f6f4ef';c.fillRect(0,0,1500,2000)
  const cover=job.kind==='封面',full=cover&&field('style')==='full'
  function picture(img,x,y,w,h,fit=false){
   const ratio=(fit?Math.min:Math.max)(w/img.width,h/img.height)
   const a=img.width*ratio,b=img.height*ratio
   c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
   c.drawImage(img,x+(w-a)/2,y+(h-b)/2,a,b);c.restore()
  }
  if(cover)picture(images[0],0,0,1500,full?2000:1500)
  else if(images.length===1)picture(images[0],60,60,1380,1770,true)
  else{
   const boxes={2:[[60,60,1380,870],[60,960,1380,870]],3:[[60,60,1380,980],[60,1070,675,760],[765,1070,675,760]],4:[[60,60,675,870],[765,60,675,870],[60,960,675,870],[765,960,675,870]]}
   images.forEach((img,i)=>picture(img,...boxes[images.length][i]))
  }
  if(full){
   const shade=c.createLinearGradient(0,1000,0,2000)
   shade.addColorStop(0,'transparent');shade.addColorStop(1,'#000b')
   c.fillStyle=shade;c.fillRect(0,1000,1500,1000)
  }
  c.fillStyle=full?'white':'#242420'
  function text(value,x,y,size,max,right=false){
   c.textAlign=right?'right':'left'
   c.font=(size>70?'600 ':'400 ')+size+'px system-ui, sans-serif'
   c.fillText(value,x,y,max)
  }
  const title=field('project')||'空间案例'
  if(cover){
   text('INTERIOR    /    PROJECT',70,1610,31,1200)
   text(title,64,1775,112,1360)
   text(field('sub'),70,1870,43,1300)
  }else text(title,60,1930,42,650)
  text(field('brand'),1440,cover?1940:1930,36,645,true)
  if(!cover)text(String(number).padStart(2,'0'),750,1930,27,100)
 }
 function render(){
  sheet.replaceChildren();if(!photos.length)return empty()
  jobs[0].ids=[+hero.value]
  jobs.forEach((job,i)=>{
   const fig=document.createElement('figure'),canvas=document.createElement('canvas'),label=document.createElement('figcaption')
   canvas.width=360;canvas.height=480
   draw(canvas,job,job.ids.map(j=>photos[j].thumb),i+1)
   label.textContent=String(i+1).padStart(2,'0')+'  /  '+job.kind
   fig.append(canvas,label);sheet.append(fig)
  })
  note()
 }
 panel.oninput=e=>{if(!busy&&e.target!==picker)render()}
 run.onclick=async()=>{
  if(busy)return
  lock(true)
  const save=window.xwSave,files=[],title=(field('project')||'空间案例').replace(/[\\/:*?"<>|\x00-\x1f]/g,'-')
  let count=0
  try{
   for(const job of jobs){
    status.textContent='正在生成 '+(count+1)+' / '+jobs.length
    const images=[]
    try{
     for(const j of job.ids)images.push(await createImageBitmap(photos[j].file))
     const canvas=document.createElement('canvas')
     canvas.width=1500;canvas.height=2000
     draw(canvas,job,images,count+1)
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95))
     if(!blob)throw Error('生成图片失败')
     const name=title+'_'+String(count+1).padStart(2,'0')+'_'+job.kind+'.jpg'
     if(save)await save(blob,name,'case')
     else files.push(new File([blob],name,{type:blob.type}))
     count++
    }finally{images.forEach(img=>img.close())}
   }
   if(!save){
    const blob=await new Promise((resolve,reject)=>{
     const w=new Worker('./worker.js')
     w.onmessage=({data})=>{w.terminate();data.blob?resolve(data.blob):reject(Error(data.error))}
     w.onerror=()=>{w.terminate();reject(Error('打包失败'))}
     w.postMessage({zip:files})
    })
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=title+'_案例.zip';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);window.xwRecord(blob,a.download,'case')
   }
   status.textContent=(save?'已保存到「案例出图」':'已请求下载 ZIP')+' · '+count+' 张'
  }catch(e){status.textContent=(save?'已保存 '+count+' 张。':'')+'导出中断，'+e.message}
  finally{lock(false)}
 }
})()
