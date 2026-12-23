;(()=>{
const api=window.xwArchive
const b=document.createElement('button')
b.id='backup';b.textContent='备份';b.title='导出和导入备份'
b.style.cssText='flex:none;font-size:13px;padding:8px'
document.querySelector('#recent').before(b)
const style=document.createElement('style')
style.textContent='.focus #backup{display:none} @media(max-width:760px){header{grid-template-columns:1fr auto auto auto}} #backup-dialog button{border:1px solid #e0e6eb} #backup-dialog p{line-height:1.7} #backup-dialog button:disabled{opacity:.5} #backup-dialog [data-export]{background:#1266dc;color:white} #backup-dialog button[hidden]{display:none}'
document.head.append(style)
const d=document.createElement('dialog')
d.id='backup-dialog';d.setAttribute('aria-label','备份与恢复')
d.innerHTML='<div><strong>备份与恢复</strong><button data-close aria-label="关闭备份">✕</button></div><p>将已保存的预设、模板、关联图片、设置和本地草稿存为一个文件。未保存的编辑、导出文件和设备路径不包含在内。</p><div><button data-export>导出备份</button><button data-import>导入备份</button><input type="file" accept=".xwbak" hidden></div><p role="status"></p><button data-undo hidden>恢复导入前的数据</button><p>备份可能包含个人照片，请妥善保管。</p>'
document.body.append(d)
const $=s=>d.querySelector(s),status=$('[role=status]'),input=$('input')
function rollback(value){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open('xw-safety',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('copies')
  r.onerror=()=>reject(r.error)
  r.onsuccess=()=>{
   const db=r.result,tx=db.transaction('copies',value?'readwrite':'readonly'),store=tx.objectStore('copies')
   const req=value?store.put(value,'previous'):store.get('previous')
   tx.oncomplete=()=>{db.close();resolve(req.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
function summary(data){
 const [collage,type,random]=api.counts(data)
 return '拼图预设 '+collage+' 条 · 字间记录 '+type+' 条 · 封面模板 '+random+' 款 · 标注预设 '+(data.db['xw-custom'].find(([k])=>k==='note-presets-v1')?.[1]?.length||0)+' 条'
}
let busy=false
async function task(fn){
 if(busy)return
 busy=true
 for(const btn of d.querySelectorAll('button'))btn.disabled=true
 try{await fn()}catch(e){status.textContent='操作未完成，'+(e.message||'请检查文件或可用空间')}
 finally{busy=false;for(const btn of d.querySelectorAll('button'))btn.disabled=false}
}
b.onclick=()=>{
 d.showModal()
 status.textContent='请先保存需要保留的编辑。'
 rollback().then(prev=>$('[data-undo]').hidden=!prev).catch(()=>{})
}
d.oncancel=e=>{if(busy)e.preventDefault()}
$('[data-close]').onclick=()=>d.close()
$('[data-export]').onclick=()=>task(async()=>{
 status.textContent='正在整理备份…'
 await new Promise(r=>setTimeout(r,500))
 const data=await api.snapshot(),blob=await api.encode(data)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob)
 a.download='戌無图像编辑-'+new Date().toISOString().replace(/[:.]/g,'-')+'.xwbak'
 d.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),120000)
 status.textContent=summary(data)+(window.outputAPI?'。请在导出目录的「备份」中查看。':'。请查看浏览器下载列表。')
})
async function restore(file){
 status.textContent='正在校验备份…'
 let incoming
 try{incoming=await api.decode(file)}catch{throw Error('文件损坏或版本不匹配，未修改本机数据。')}
 if(!confirm('恢复 '+new Date(incoming.created).toLocaleString()+' 的备份？\n'+summary(incoming)+'\n将替换本机预设、设置和草稿，未保存的编辑会丢失。导入前自动保留一份本机副本。')){status.textContent='已取消导入';return}
 status.textContent='正在保存本机副本…'
 await new Promise(r=>setTimeout(r,900))
 const previous=await api.snapshot()
 await rollback(await api.encode(previous))
 $('[data-undo]').hidden=false
 document.querySelector('main').replaceChildren()
 try{
  await new Promise(r=>setTimeout(r,150))
  await api.apply(incoming)
  sessionStorage.setItem('xw.restored',summary(incoming))
 }catch(err){
  await api.apply(previous)
  sessionStorage.setItem('xw.restored','导入失败，已还原原有数据。')
 }
 location.reload()
}
$('[data-import]').onclick=()=>{input.value='';input.click()}
input.onchange=()=>{if(input.files.length)task(()=>restore(input.files[0]))}
$('[data-undo]').onclick=()=>task(async()=>restore(await rollback()))
const result=sessionStorage.getItem('xw.restored')
if(result){sessionStorage.removeItem('xw.restored');d.showModal();status.textContent=result;$('[data-undo]').hidden=false}
})()
