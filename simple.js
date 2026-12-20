;(()=>{
 const by=id=>document.getElementById(id)
 const head=document.querySelector('header')
 const more=document.createElement('button')
 more.id='more';more.textContent='更多';more.setAttribute('aria-expanded','false')
 more.insertAdjacentHTML('beforeend',icon('M6 9l6 6 6-6'))
 const menu=document.createElement('section')
 menu.id='extras';menu.setAttribute('aria-label','更多功能')
 menu.hidden=true
 const close=()=>{menu.hidden=true;more.setAttribute('aria-expanded','false')}
 function toggle(){
  if(document.body.classList.contains('focus')){by('expand').click();return}
  if(!menu.hidden)return close()
  menu.hidden=false;more.setAttribute('aria-expanded','true')
 }
 more.onclick=toggle
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!more.contains(e.target))close()},true)
 window.addEventListener('blur',close)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){close();more.focus()}
  if(e.key==='ArrowDown'&&e.target===more){e.preventDefault();if(menu.hidden)toggle();menu.querySelector('button').focus()}
 })
 menu.onkeydown=e=>{
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  const all=[...menu.querySelectorAll('button')]
  all[(all.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+all.length)%all.length].focus()
 }
 menu.addEventListener('click',e=>{if(e.target.closest('button')){close();more.focus()}},true)
 head.append(more,menu)
 head.classList.add('simple')
 more.setAttribute('aria-controls','extras')
 const add=(id,label,path,action)=>{
  const item=by(id)||document.createElement('button')
  item.id=id
  if(action)item.onclick=action
  if(label)item.textContent=label
  if(path)item.insertAdjacentHTML('afterbegin',icon(path))
  menu.append(item)
  return item
 }
 add('media')
 add('recent')
 add('flow','批量处理','M4 4h12v12H4zM8 20h12V8')
 window.xwCase=async files=>{
  try{
   await import('./case.js?v=slim')
   window.xwCase(files)
  }catch{alert('案例工具加载失败，请检查网络或更新离线缓存')}
 }
 add('case-entry','案例出图','M3 5h18v14H3zM3 14h18M10 5v9',()=>window.xwCase())
 menu.append(document.createElement('hr'))
 add('drafts','草稿管理','M4 4h12l4 4v12H4zM8 4v6h8V4M8 20v-6h8v6',()=>window.xwSection('draft'))
 add('backup','备份与恢复','M4 7h16v13H4zM3 3h18v4H3zM9 12h6')
 add('preferences','导出目录与离线','M3 6h7l2 3h9v11H3z',()=>window.xwSection('settings'))
 menu.append(document.createElement('hr'))
 const theme=add('night')
 const nightLabel=()=>theme.dataset.caption=document.documentElement.classList.contains('night')?'浅色模式':'深色模式'
 nightLabel();theme.addEventListener('click',nightLabel)
 const expand=add('expand')
 expand.addEventListener('click',()=>{
  const focus=document.body.classList.contains('focus')
  more.innerHTML=focus?'显示导航':'更多'+icon('M6 9l6 6 6-6')
 })
 const flow=by('flow')
 new MutationObserver(()=>{
  if(flow.textContent==='批量')flow.textContent='批量处理'
  more.dataset.progress=flow.textContent.includes('/')?flow.textContent:''
 }).observe(flow,{childList:true})
})()
