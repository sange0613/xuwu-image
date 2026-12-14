const icons=[
'M3 3h18v18H3zM11 3v18M11 12h10',
'M9 3v6H3m6 0L3 3m12 18v-6h6m-6 0 6 6',
'M12 2C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-12ZM9 14q0 3 3 3',
'M5 2h9l5 5v15H5zM14 2v6h5M8 13h8M8 17h5',
'M4 7V4h16v3M12 4v16m-4 0h8',
'M4 3h16v18H4zM8 7h8M8 11h4M4 18l5-4 3 2 4-4 4 4',
'M3 6h3q3 0 6 6t6 6h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
'M3 3h18v18H3zM3 13h9m0 8V9m0 4h4M8 3v5']
function icon(d){return '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'}
const recent=document.querySelector('#recent'),box=document.querySelector('dialog'),list=box.querySelector('output'),toast=document.querySelector('#toast')
recent.insertAdjacentHTML('afterbegin',icon('M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5'))
const records=[]
let timer
function removeLast(){URL.revokeObjectURL(records.pop().url)}
function render(){
 list.replaceChildren()
 recent.toggleAttribute('data-full',records.length>0)
 if(!records.length)list.textContent='尚未生成下载文件'
 for(const r of records){
 const row=document.createElement('article')
 row.innerHTML='<section><span></span><small></small></section><a>重新下载</a>'
 const title=row.querySelector('span')
 title.title=title.textContent=r.name
 row.querySelector('small').textContent=r.info
 const a=row.querySelector('a');a.download=r.name;a.href=r.url
 list.append(row)
 }
}
window.xwRecord=(blob,name,id)=>{
 const tool=tools.find(t=>t[0]===id)?.[1]
 const keep=blob.size<=128*1024*1024
 if(keep){
 records.unshift({name,url:URL.createObjectURL(blob),size:blob.size,info:[tool,blob.size<1048576?Math.ceil(blob.size/1024)+' KB':(blob.size/1048576).toFixed(1)+' MB',new Date().toTimeString().slice(0,8)].join(' · ')})
 while(records.length>8||records.reduce((n,r)=>n+r.size,0)>128*1024*1024)removeLast()
 render()
 }
 toast.textContent=keep?'已请求下载 · '+name+'　查看记录':'文件超过 128 MB，请查看浏览器下载列表'
 clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',3500)
}
recent.onclick=()=>{render();box.showModal()}
toast.onclick=recent.onclick
box.querySelector('#clear').onclick=()=>{while(records.length)removeLast();render()}
box.querySelector('#close').onclick=()=>box.close()
