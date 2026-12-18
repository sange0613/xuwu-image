import {resolveTypography} from './typography.js';
import {historyLimit,packHistory,unpackHistory,readHistory,writeHistory,templateAssets} from './history.js';
import {exportDimensions} from './export-quality.js';
import {styleFamilies,styleFamily,filterStyles,familyCount} from './style-families.js';
import {generateComposition,structureNames,caseRoutes} from './generative.js';
import {generativeStyles,applyGenerativeStyle} from './generative-styles.js';
import {masterPresets,masterFields,applyMaster} from './master-presets.js';
import {defaultLayers,layerNames} from './combination.js';
import {observedPresets} from './reference-presets.js';
import {catalog,filterCatalog,groups} from './catalog.js';
import {palettes,dimensions,layoutNames} from './layout.js';
import {render as renderCover} from './render.js';
import {paletteLibrary,paletteGroups,paletteState,matchedPairs} from './palettes.js';
import {randomIndex,preserveCopy,sampleIndices} from './selection.js';
const $=id=>document.getElementById(id);
function syncTheme(){
 const dark=document.documentElement.dataset.theme==='dark';
 $('theme-toggle').setAttribute('aria-pressed',String(dark));
 $('theme-toggle').textContent=dark?'浅色模式':'暗色模式';
}
$('theme-toggle').addEventListener('click',()=>{
 const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
 document.documentElement.dataset.theme=theme;
 try{localStorage.setItem('cover-studio:theme',theme);}catch{}
 syncTheme();
});
syncTheme();
const names=layoutNames;
let state={...masterPresets[0].copy,layout:catalog.findIndex(p=>p.source==='master'),referenceKey:'right-photo',layers:{...defaultLayers},locks:{},experimental:true,ratio:masterPresets[0].ratio,title:masterPresets[0].copy.title,subtitle:masterPresets[0].copy.subtitle,kicker:masterPresets[0].copy.kicker,bg:'#f5f0e0',fg:'#080a07',accent:'#f5f2e9',fontSize:110,font:'auto',zoom:1,pan:50,variant:.5,serial:1};
let image=null,imageName='示例图',mode=String(state.layout),history=[],active=-1,toastTimer,uploadVersion=0;
const samplePhotoImages=new Map();
let defaultSampleImage=null;
let backgroundImage=null,backgroundName='',backgroundUploadVersion=0;
let selectedWindow=-1;
let windowPreset='';
const windowImages=new Map();
function photoEdits(s){
 return s.photoWindows?.[catalog[s.layout]?.id]||{};
}
function renderWindowEdits(s){
 return Object.fromEntries(Object.entries(photoEdits(s)).map(([key,edit])=>{
  if(edit.file&&!windowImages.has(edit.id)){
   windowImages.set(edit.id,null);
   loadImage(edit.file).then(img=>{windowImages.set(edit.id,img);paint();}).catch(()=>windowImages.delete(edit.id));
  }
  return [key,{...edit,image:windowImages.get(edit.id)}];
 }));
}
function currentExportSize(){return exportDimensions(state.ratio,[image,backgroundImage,...Object.values(photoEdits(state)).map(edit=>windowImages.get(edit.id)),...(userUploaded?[]:samplePhotoImages.get(catalog[state.layout]?.id)||[])],undefined,state.exportQuality||'highest');}
function render(canvas,s,img,width=900,automatic=true){renderCover(canvas,{...s,windowEdits:renderWindowEdits(s),preservePhotoColor:userUploaded,autoInk:automatic&&(s.autoInk??(userUploaded||Boolean(backgroundImage)))},img,width,backgroundImage,userUploaded?[]:samplePhotoImages.get(catalog[s.layout]?.id)||[]);}
let studioReady=false,userUploaded=false,copyEdited=false;const sampleImages=new Map();
$('title').value=state.title;$('subtitle').value=state.subtitle;
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3200);}
function fitPreview(){const canvas=$('preview'),stage=canvas.parentElement,css=getComputedStyle(stage),w=stage.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight),h=stage.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom),ratio=canvas.width/canvas.height;if(w<=0||h<=0)return;const width=Math.min(w,h*ratio);canvas.style.width=Math.floor(width)+'px';canvas.style.height=Math.floor(width/ratio)+'px';}
if(typeof ResizeObserver==='function')new ResizeObserver(fitPreview).observe($('preview').parentElement);
let previewFontKey='';
let fontPreviewState='';
const fontLoads=new Map();
function loadTitleFont(key){
 if(!key?.startsWith('zijian-'))return Promise.resolve();
 if(!fontLoads.has(key)){
  const {weight,family}=resolveTypography(key);
  const face=family.split(',')[0];
  const loading=document.fonts.load(`${weight} 24px ${face}`,'光落在日常 项目案例 ABC 123').then(faces=>{
   if(!faces.length)throw new Error('Font face missing');
  }).catch(error=>{fontLoads.delete(key);throw error;});
  fontLoads.set(key,loading);
 }
 return fontLoads.get(key);
}
function updateEditorPreview(){
 const selected=state.font;
 if(previewFontKey!==selected){
  previewFontKey=selected;
  fontPreviewState=selected?.startsWith('zijian-')?'字体加载中…':'';
  if(fontPreviewState)loadTitleFont(selected).then(()=>{
   if(state.font!==selected)return;
   fontPreviewState='字体已加载';paint();
  }).catch(()=>{
   if(state.font!==selected)return;
   fontPreviewState='字体加载失败 · 当前显示备用字体';paint();
  });
 }
 $('font-load-status').textContent=fontPreviewState;
 for(const key of ['title','subtitle']){
  $(key+'-count').textContent=`${$(key).value.length} / ${$(key).maxLength}`;
 }
 $('title-width-control').hidden=!['folder','recommendation'].includes(catalog[state.layout]?.source);
 $('title-width').value=state.titleWidth??100;
 $('title-width-value').value=(state.titleWidth??100)+'%';
 $('font-value').value=Math.round(state.fontSize/110*100)+'%';
 $('reset-title-size').disabled=state.fontSize===110;
 const specimen=$('font-specimen');
 specimen.textContent=state.title.trim()||'案例封面 / PROJECT';
 const font=resolveTypography(state.font,state.layout);
 specimen.style.fontFamily=state.font==='auto'?'inherit':font.family;
 specimen.style.fontWeight=state.font==='auto'?'400':font.weight;
 specimen.hidden=state.font==='auto';
 const describe=(img,name)=>img?`${name} · ${img.naturalWidth} × ${img.naturalHeight}`:name;
 $('photo-status').textContent='案例图 · '+(userUploaded?describe(image,imageName):'模板示例');
 $('background-status').textContent='整页背景 · '+describe(backgroundImage,backgroundName||'未上传');
}
function openTool(id){
 for(const tab of document.querySelectorAll('[data-tool]')){
  const selected=tab.dataset.tool===id;
  tab.setAttribute('aria-pressed',String(selected));
  $(tab.dataset.tool).hidden=!selected;
 }
 $('scope-tools').hidden=id==='colors'||id==='frequent';
 if(id==='frequent')showFrequent();
}
document.querySelectorAll('[data-tool]').forEach(tab=>tab.onclick=()=>openTool(tab.dataset.tool));
for(const label of document.querySelectorAll('.canvas-upload-row .upload')){
 label.tabIndex=0;
 label.setAttribute('role','button');
 label.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();label.control.click();}};
 label.ondragover=e=>{e.preventDefault();label.classList.add('over');};
 label.ondragleave=()=>label.classList.remove('over');
 label.ondrop=e=>{
  e.preventDefault();label.classList.remove('over');
  const files=e.dataTransfer.files;
  if(files.length!==1||!files[0].type.startsWith('image/'))return toast('请拖入一张图片');
  label.control.files=files;
  label.control.dispatchEvent(new Event('change'));
 };
}

// Store only mutable settings and references to decoded photos. Group continuous edits.
const past=[],future=[];
let drag=null;
let present,groupKey,lastTime=0;
function captureDraft(){
 return {state:structuredClone(state),image,imageName,userUploaded,copyEdited,backgroundImage,backgroundName};
}
function syncUndo(){
 $('undo').disabled=!past.length;
 $('redo').disabled=!future.length;
}
function checkpoint(){
 if(!present)return;
 const target=document.activeElement;
 const key=drag?'crop':target.matches('textarea,input[type=range],input[type=color]')?target.id:null;
 const now=performance.now();
 if(!key||key!==groupKey||now-lastTime>700){
  past.push(present);
  if(past.length>30)past.shift();
 }
 groupKey=key;lastTime=now;
 present=captureDraft();future.length=0;syncUndo();
}
function travel(from,to){
 if(!from.length)return;
 to.push(captureDraft());
 present=from.pop();groupKey=null;
 uploadVersion++;backgroundUploadVersion++;
 ({image,imageName,backgroundImage,backgroundName,userUploaded,copyEdited}=present);
 state=structuredClone(present.state);
 mode=state.combination?'combine':String(state.layout);
 active=-1;
 sync();showHistory();refreshSelectedSample();syncUndo();
}
$('undo').onclick=()=>travel(past,future);
$('redo').onclick=()=>travel(future,past);
document.addEventListener('keydown',e=>{
 if(!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='z'||e.target.matches('textarea,input,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
 e.preventDefault();$(e.shiftKey?'redo':'undo').click();
});

function paint(){updateEditorPreview();if(!image)return;updateStyleNote();render($('preview'),state,image);fitPreview();const d=currentExportSize();$('canvas-size').textContent=`无损 PNG · ${d.width} × ${d.height} px${d.limited?' · 浏览器尺寸上限':''}`;$('layout-name').textContent=state.combination?'组合 / 图、字、装饰独立抽取':['master','folder','recommendation','generative'].includes(catalog[state.layout].source)?names[state.layout]:catalog[state.layout].source==='observed'?`视频 ${catalog[state.layout].time} 秒 / ${names[state.layout]}`:`基础 / ${names[state.layout]}`;document.querySelectorAll('[data-ratio]').forEach(b=>b.classList.toggle('selected',b.dataset.ratio===state.ratio||(b.dataset.ratio==='original'&&!document.querySelector('[data-ratio="'+state.ratio+'"]')&&state.ratio===catalog[state.layout].ratio)));document.querySelectorAll('[data-palette]').forEach(b=>b.classList.toggle('chosen',paletteLibrary[b.dataset.palette].id===state.paletteId));}
function sync(){
 $('photo-matte-color').value=state.photoMatteColor||'#ffffff';
 $('sample-photo-matte').disabled=!userUploaded;

 $('fold-proportions').hidden=!state.freeFold;
 $('fold-x').value=state.foldSplitX??0;
 $('fold-y').value=state.foldSplitY??0;

 for(const key of [...masterFields,'bg','fg','accent'])$(key).value=state[key]??'';
 $('background-opacity').value=state.backgroundOpacity??100;$('background-opacity-value').value=(state.backgroundOpacity??100)+'%';$('background-name').textContent=backgroundName||'未添加背景图';$('remove-background').disabled=!backgroundImage;$('remove-case-photo').disabled=!userUploaded;
 $('export-quality').value=state.exportQuality||'highest';
 $('auto-ink').checked=state.autoInk??(userUploaded||Boolean(backgroundImage));
 $('font').value=state.font||'auto';$('font-size').value=state.fontSize;$('font-value').value=state.fontSize;
 $('pan-y').value=state.panY??50;$('pan-y-value').value=(state.panY??50)+'%';
 $('zoom').value=Math.round(state.zoom*100);$('zoom-value').value=Math.round(state.zoom*100)+'%';$('pan').value=state.pan;$('pan-value').value=state.pan+'%';
 $('free-design').value=state.freeDesign??'custom';$('free-shuffle-design').checked=Boolean(state.freeShuffleDesign);$('free-route').value=state.freeRoute??'auto';$('free-overlay').checked=Boolean(state.freeOverlay);$('free-paragraphs').value=state.freeParagraphs??'';$('free-freedom').value=state.freeFreedom??65;$('free-freedom-value').value=state.freeFreedom??65;$('free-rules').checked=state.freeRules!==false;$('free-photo').checked=Boolean(state.freePhoto);updateActiveStyle();paint();updatePaletteName();
}
function updateActiveStyle(){document.querySelectorAll('#layout-list [data-mode], #frequent-list [data-mode]').forEach(b=>{const chosen=Number(b.dataset.mode)===state.layout;b.classList.toggle('selected',chosen);b.setAttribute('aria-pressed',String(chosen));});}
let historySaveTimer,historyStorageWarning=false;
function persistHistory(){clearTimeout(historySaveTimer);historySaveTimer=setTimeout(()=>{writeHistory(packHistory(history,active)).catch(()=>{if(!historyStorageWarning){historyStorageWarning=true;toast('浏览器存储已满，当前记录仍可回看；刷新后可能无法保留');}});},100);}
window.addEventListener('pagehide',()=>{clearTimeout(historySaveTimer);if(history.length)writeHistory(packHistory(history,active)).catch(()=>{});});
$('save-version').addEventListener('click',()=>{if(!image)return;state.serial++;remember('保存');toast('已保存当前版本');});
function updateHistoryNavigation(){$('history-prev').disabled=!history.length||active>=history.length-1;$('history-next').disabled=active<=0;}
let checkpointQueued=false;
function scheduleCheckpoint(){
 if(checkpointQueued||!present)return;
 checkpointQueued=true;
 queueMicrotask(()=>{checkpointQueued=false;checkpoint();});
}
let autoDraftTimer
 function edited(){
 clearTimeout(autoDraftTimer)
 autoDraftTimer=setTimeout(()=>{if(image&&active===-1){
  if(history[0]?.kind==='自动草稿')history.shift()
  remember('自动草稿')
 }},700)
 scheduleCheckpoint();active=-1;document.querySelectorAll('.history-card').forEach(b=>b.classList.remove('active'));updateHistoryNavigation();paint();}
function remember(kind='随机'){if(!image)return;const thumbnail=document.createElement('canvas');render(thumbnail,state,image,150);history.unshift({state:structuredClone(state),image,imageName,backgroundImage,backgroundName,userUploaded,copyEdited,kind,thumbnail:thumbnail.toDataURL('image/png')});history=history.slice(0,historyLimit);active=0;showHistory();persistHistory();}
function rememberBeforeRandom(){if(active===-1||!history.length)remember('起点');}
function restoreHistory(i,notify=true){const entry=history[i];if(!entry)return;state=structuredClone(entry.state);image=entry.image;imageName=entry.imageName;backgroundImage=entry.backgroundImage||null;backgroundName=entry.backgroundName||'';userUploaded=Boolean(entry.userUploaded);copyEdited=Boolean(entry.copyEdited);active=i;mode=state.combination?'combine':String(state.layout);$('style-group').value=styleFamily(catalog[state.layout]);$('style-source').value='全部';$('style-search').value='';sync();showStyles();showHistory();persistHistory();refreshSelectedSample();if(notify)scheduleCheckpoint();if(notify)toast('已恢复这张封面');}
$('history-prev').addEventListener('click',()=>restoreHistory(active<0?0:active+1));
$('history-next').addEventListener('click',()=>{if(active>0)restoreHistory(active-1);});
function showHistory(){const root=$('history');root.replaceChildren();history.forEach((entry,i)=>{const b=document.createElement('button');b.className='history-card'+(i===active?' active':'');b.title=`${entry.kind||'记录'} · ${names[entry.state.layout]}`;b.setAttribute('aria-label',`恢复记录 ${history.length-i} · ${names[entry.state.layout]}`);const img=document.createElement('img');img.src=entry.thumbnail;img.alt=names[entry.state.layout];const number=document.createElement('span');number.textContent=String(history.length-i).padStart(2,'0');b.append(img,number);b.addEventListener('click',()=>restoreHistory(i));root.append(b);});if(!history.length){const p=document.createElement('p');p.className='history-empty';p.textContent='随机封面自动保存，可随时回到上一张。';root.append(p);}$('count').textContent=history.length;updateHistoryNavigation();root.children[active]?.scrollIntoView({block:'nearest',inline:'nearest'});}
$('reset-title-size').addEventListener('click',()=>{state.fontSize=110;$('font-size').value=110;edited();});
$('font').addEventListener('change',()=>{state.font=$('font').value;previewFontKey='';edited();});
function filtered(){return filterStyles($('style-group').value||'全部样式',$('style-search').value,$('style-source').value||'全部');}
const allLayers=Object.fromEntries(Object.keys(layerNames).map(key=>[key,true]));
function updateStyleNote(){
 updateWindowControls();
 const p=catalog[state.layout],isMaster=p.source==='master',isFolder=['folder','recommendation'].includes(p.source),isGenerative=p.source==='generative';
 document.querySelector('label[for="brand"]').textContent=isGenerative?'名称 / 作者':'品牌文字';document.querySelector('label[for="kicker"]').textContent=isGenerative?'日期 / 时间':'角标 / 落款';$('generative-controls').hidden=!isGenerative;$('paragraph-editor').hidden=!isGenerative;$('generative-actions').hidden=!isGenerative;if(isGenerative)$('free-structure').textContent='当前结构：'+generateComposition(state).name+' · 方案 '+(state.freeSeed??3011);
 $('selected-text-fields').hidden=!(isMaster||isFolder);
 const visibleFields=isGenerative?['brand']:isFolder?p.fields:isMaster?({tea:['brand','vertical','left','right','body'],forest:['brand','eyebrow'],fields:['left','right','metaLeft','metaRight','body','fineprint']}[p.composition.slice(7)]):[];
 for(const key of masterFields.filter(k=>!['title','subtitle','kicker'].includes(k))){$(key).hidden=!visibleFields.includes(key);document.querySelector('label[for="'+key+'"]').hidden=!visibleFields.includes(key);}
 $('subtitle').hidden=(isMaster&&p.composition==='master:fields')||(isFolder&&!p.fields.includes('subtitle'));
 $('kicker').hidden=isFolder&&!p.fields.includes('kicker');document.querySelector('label[for="kicker"]').hidden=$('kicker').hidden;document.querySelector('label[for="subtitle"]').parentElement.hidden=$('subtitle').hidden;
 document.querySelector('[data-ratio="original"]').hidden=!p.ratio;
 $('image-name').textContent=userUploaded?imageName:'示例背景 · 可上传替换';
 $('style-note').textContent=p.family==='蓝字留白'?p.note:isGenerative?'参考文字海报的共同规律：密集信息、共用网格、分段横线和底部留白。每次重新构图随机调整布局和字号；导出与版本保存保留当前方案。':isFolder?`${p.note}。文字位置按原图设置，字体使用本机近似；照片窗口可上传替换。`:isMaster?`${p.credit}。${p.fontNote}`:p.source==='observed'?`视频 ${p.time} 秒 · ${p.fontNote}`:'基础排版';
 $('reference').disabled=!p.referenceImage;$('reference').title=p.referenceImage?'查看原始参考':'这款暂无可对照的单张原图';$('reference-copy').disabled=!['observed','master','folder','recommendation','generative'].includes(p.source);
}
function selectionDraft(value,options={}){
 const index=Number(value),p=catalog[index];if(!p)return;
 const previous={...state},keepCopy=copyEdited||options.preserveCopy,keepPalette=(Boolean(state.paletteId)||options.preservePalette)&&!options.resetPalette;
 let next=structuredClone(state);
next.layout=index;next.combination=null;
 if(['master','folder','recommendation'].includes(p.source)){next=applyMaster(next,p,index);next.font=p.font||'auto';if(!keepCopy)Object.assign(next,p.copy);if(!userUploaded){next.zoom=1;next.pan=50;next.panY=50;}}
 if(p.source==='generative'){next.freeFold=false;if(next.freeRoute?.startsWith('case'))next.freeRoute='auto';if(!next.freeTypography||options.resetPalette){next.freeTypography={heading:'bold',body:'sans'};next.freeDesign='custom';}if(!keepCopy)Object.assign(next,p.copy);next.freeParagraphs??=copyEdited?(next.body||''):p.copy.freeParagraphs;next.freeSeed=options.keepSeed?next.freeSeed:Math.floor(Math.random()*2147483647);next.freeFreedom??=65;next.ratio='3:4';next.font='auto';next.fontSize=110;if(!keepPalette)[next.bg,next.fg,next.accent]=p.colors;}
 if(p.source==='observed'){next.ratio=p.ratio;next.referenceKey=p.composition.slice(9);[next.bg,next.fg,next.accent]=p.colors;next.font='auto';next.fontSize=110;next.layers={...allLayers};if(!keepCopy)Object.assign(next,p.copy);}
 if(keepCopy)next=preserveCopy(previous,next,masterFields);
 if(keepPalette){for(const key of ['bg','fg','accent','photoInk','paletteId'])next[key]=previous[key];}else{delete next.paletteId;delete next.photoInk;}
 if($('lock-ratio').checked)next.ratio=previous.ratio;
 return next;
}
const sampleRequests=new Map();
function loadPresetSample(p){
 if(!p?.backgroundImage&&!p?.photoAssets?.length)return Promise.resolve();
 if(!sampleRequests.has(p.id)){
  const tasks=[];
  if(p.backgroundImage)tasks.push(loadImage(p.backgroundImage).then(img=>sampleImages.set(p.id,img)));
  if(p.photoAssets?.length)tasks.push(Promise.all(p.photoAssets.map(loadImage)).then(slots=>samplePhotoImages.set(p.id,slots)));
  sampleRequests.set(p.id,Promise.allSettled(tasks));
 }
 return sampleRequests.get(p.id);
}
function refreshSelectedSample(){
 const preset=catalog[state.layout];
 if(userUploaded||!preset?.backgroundImage&&!preset?.photoAssets?.length)return;
 const original=image;
 loadPresetSample(preset).then(()=>{
  if(userUploaded||catalog[state.layout]!==preset||image!==original)return;
  if(sampleImages.has(preset.id))image=sampleImages.get(preset.id);
  if(present?.state.layout===state.layout&&!present.userUploaded)present.image=image;
  paint();
 });
}
function selectMode(value,options={}){
 const next=selectionDraft(value,options);if(!next)return;
 state=next;mode=String(state.layout);
 if(!userUploaded&&['master','folder','recommendation'].includes(catalog[state.layout].source))image=sampleImages.get(catalog[state.layout].id)||sampleImages.get(masterPresets[0].id)||image;
 sync();edited();updatePaletteName();refreshSelectedSample();
}
function eligiblePalettes(){
 const group=$('palette-group').value||'全部';
 const pool=paletteLibrary.filter(p=>(group==='全部'||p.group===group)&&p.id!==state.paletteId);
 return pool;
}
function randomPalette(){
 const pool=eligiblePalettes();
 return pool[Math.floor(Math.random()*pool.length)]||paletteLibrary[0];
}
function randomStyle(all=false){
 if(!studioReady||!image)return;
 const pool=all?catalog:filtered(),index=sampleIndices(pool.map(p=>p.index),state.layout)[0];
 if(index===undefined)return toast('没有匹配的样式，请调整筛选');
 rememberBeforeRandom();selectMode(index,{preserveCopy:true,preservePalette:!$('random-with-color').checked});
 if($('random-with-color').checked)choosePalette(randomPalette());
 if(all){$('style-group').value='全部样式';$('style-source').value='全部';$('style-search').value='';}
 showStyles();remember();toast(`随机样式 · ${catalog[index].name} · 文字与背景已保留`);
}
$('random-style').addEventListener('click',()=>randomStyle());
$('random-all').addEventListener('click',()=>randomStyle(true));
$('recolor-current').addEventListener('click',()=>{if(!studioReady||!image)return;rememberBeforeRandom();choosePalette(randomPalette());remember('配色');toast('已换配色 · 排版、文字与背景保留');});
let candidateVersion=0;
let previousBatch=[];
let previousColorBatch=[];
function photoTone(img){
 if(!img)return null;
 const sample=document.createElement('canvas');
 sample.width=sample.height=24;
 const c=sample.getContext('2d');
 c.drawImage(img,0,0,24,24);
 const pixels=c.getImageData(0,0,24,24).data;
 const sum=[0,0,0];
 let count=0;
 for(let i=0;i<pixels.length;i+=4){
  const light=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
  if(pixels[i+3]<180||light<20||light>240)continue;
  for(let k=0;k<3;k++)sum[k]+=pixels[i+k];
  count++;
 }
 return count?sum.map(v=>v/count):null;
}
let pairRound=0;
async function generateCandidates(pair=$('batch-mode').value==='pair'){
 if(!studioReady||!image)return;
 const colorOnly=pair||$('batch-mode').value==='color';
 const tone=pair?photoTone(userUploaded?image:backgroundImage||image):null;
 const pairs=pair?matchedPairs(tone,pairRound++):null;
 const pool=filtered().map(p=>p.index);
 const unseen=pool.filter(index=>!previousBatch.includes(index));
 const preferred=sampleIndices(unseen,state.layout,6);
 const indices=colorOnly?[]:[...preferred,...sampleIndices(pool.filter(i=>!preferred.includes(i)),state.layout,6-preferred.length)];
 const palettes=eligiblePalettes();
 const paletteIndices=palettes.map((_,i)=>i);
 const freshColors=paletteIndices.filter(i=>!previousColorBatch.includes(palettes[i].id));
 const fresh=sampleIndices(freshColors,-1,6);
 const colors=pair?pairs.map(entry=>entry.p):[...fresh,...sampleIndices(paletteIndices.filter(i=>!fresh.includes(i)),-1,6-fresh.length)].map(i=>palettes[i]);
 const targets=colorOnly?colors.map(()=>state.layout):indices;
 if(!targets.length)return toast('没有匹配的样式，请调整筛选');
 if(colorOnly)previousColorBatch=colors.map(p=>p.id);
 else previousBatch=indices;
 $('regenerate-six').onclick=()=>generateCandidates(pair);
 const version=++candidateVersion,root=$('candidate-grid');root.replaceChildren();
 const direction=pair?(tone?'按图片色调搭配 · 保留排版':'字体与配色 · 保留排版'):colorOnly?'同一排版 · 不同配色':$('style-group').value;
 $('candidate-caption').textContent=`${direction} · ${targets.length} 张候选`;
 if(!$('candidate-dialog').open)$('candidate-dialog').showModal();
 const round={image,imageName,backgroundImage,backgroundName,userUploaded,copyEdited:true};
 const drafts=targets.map((index,i)=>{
  const s=colorOnly?structuredClone(state):selectionDraft(index,{preserveCopy:true,preservePalette:true});
  if(!colorOnly&&userUploaded){s.zoom=state.zoom;s.pan=state.pan;}
  if(pair)s.font=pairs[i].font;
  const palette=(colorOnly||$('random-with-color').checked)?colors[i]:null;
  if(palette){Object.assign(s,paletteState(palette));s.freeBodyInk=undefined;if(catalog[index].source==='generative')s.freeDesign='custom';}
  const img=!colorOnly&&!userUploaded&&['master','folder','recommendation'].includes(catalog[index].source)?sampleImages.get(catalog[index].id)||sampleImages.get(masterPresets[0].id)||image:image;
  return {state:s,...round,image:img};
 });
 await Promise.allSettled(drafts.flatMap(draft=>[
  loadTitleFont(draft.state.font),
  draft.userUploaded?Promise.resolve():loadPresetSample(catalog[draft.state.layout])
 ]));
 for(const draft of drafts)if(!draft.userUploaded)draft.image=sampleImages.get(catalog[draft.state.layout].id)||draft.image;
 await document.fonts.ready;
 for(const [i,draft] of drafts.entries()){
  if(version!==candidateVersion||!$('candidate-dialog').open)return;
  const b=document.createElement('button'),canvas=document.createElement('canvas'),name=document.createElement('span'),color=document.createElement('small');
  b.className='candidate-card';b.setAttribute('aria-label',`套用候选 ${i+1}`);
  renderCover(canvas,{...draft.state,windowEdits:renderWindowEdits(draft.state),preservePhotoColor:draft.userUploaded,autoInk:draft.state.autoInk??(draft.userUploaded||Boolean(draft.backgroundImage))},draft.image,480,draft.backgroundImage,draft.userUploaded?[]:samplePhotoImages.get(catalog[draft.state.layout].id)||[]);
  name.textContent=pair?pairs[i].label:catalog[draft.state.layout].name;color.textContent=paletteLibrary.find(p=>p.id===draft.state.paletteId)?.name||'当前配色';
  b.append(canvas,name,color);b.addEventListener('click',()=>{
   rememberBeforeRandom();state=structuredClone(draft.state);image=draft.image;imageName=draft.imageName;backgroundImage=draft.backgroundImage;backgroundName=draft.backgroundName;userUploaded=draft.userUploaded;copyEdited=true;mode=String(state.layout);
   sync();edited();showStyles();remember('候选');$('candidate-dialog').close();toast('已套用候选封面并保存');
  });root.append(b);
  await new Promise(resolve=>requestAnimationFrame(resolve));
 }
}
$('batch-mode').addEventListener('change',()=>{$('generate-six').disabled=!studioReady||(!filtered().length&&$('batch-mode').value==='layout');});
$('generate-six').onclick=()=>{pairRound=0;generateCandidates();};
$('compare-pairs').onclick=()=>{pairRound=0;generateCandidates(true);};

$('close-candidates').addEventListener('click',()=>$('candidate-dialog').close());
$('candidate-dialog').addEventListener('close',()=>candidateVersion++);
function updatePaletteName(){$('palette-name').textContent=paletteLibrary.find(p=>p.id===state.paletteId)?.name||'参考原配色';}
function choosePalette(p){Object.assign(state,paletteState(p));if(catalog[state.layout].source==='generative')state.freeDesign='custom';state.freeBodyInk=undefined;sync();edited();updatePaletteName();}
function showPalettes(){const root=$('palettes');root.replaceChildren();const group=$('palette-group').value||'全部';paletteLibrary.forEach((p,i)=>{if(group!=='全部'&&p.group!==group)return;const [bg,fg,accent]=p.colors,b=document.createElement('button');b.dataset.palette=i;b.style.background=`conic-gradient(${bg} 0 50%,${fg} 50% 75%,${accent} 75% 100%)`;b.title=p.group+' · '+p.name;b.setAttribute('aria-label',b.title);b.classList.toggle('chosen',state.paletteId===p.id);b.addEventListener('click',()=>choosePalette(p));root.append(b);});}
for(const group of paletteGroups){const o=document.createElement('option');o.value=group;o.textContent=group;$('palette-group').append(o);}
$('palette-count').textContent=paletteLibrary.length+' 组';$('palette-group').addEventListener('change',showPalettes);
$('random-palette').addEventListener('click',()=>{const group=$('palette-group').value,pool=paletteLibrary.filter(p=>(group==='全部'||p.group===group)&&p.id!==state.paletteId);choosePalette(pool[Math.floor(Math.random()*pool.length)]||paletteLibrary[0]);toast('配色已更新 · 排版与文字已保留');});showPalettes();

$('reference-copy').addEventListener('click',()=>{const p=state.combination?observedPresets.find(p=>p.composition===`observed:${state.combination.text}`):catalog[state.layout];if(!p)return;selectMode(String(catalog.findIndex(x=>x.id===p.id)),{resetPalette:true});Object.assign(state,p.copy);copyEdited=false;sync();edited();toast(['master','folder','recommendation'].includes(p.source)?'已载入参考文字；背景仍可替换':'已载入该帧文案和配色');});
$('reference').addEventListener('click',()=>{const root=$('reference-frames');root.replaceChildren();const current=catalog[state.layout];const baseline=$('reference-baseline');baseline.replaceChildren();if(!state.combination){
 const canvas=referenceCanvas({...current,index:state.layout},450);
 const overlay=document.createElement('img');
 overlay.src=current.referenceImage;overlay.alt='';overlay.className='reference-overlay-image';
 baseline.append(canvas,overlay);
 $('reference-opacity').value='0';$('reference-opacity-value').value='0%';
}$('reference-rebuild').hidden=Boolean(state.combination);if(['master','folder','recommendation','generative'].includes(current.source)&&!state.combination){const figure=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');img.src=current.referenceImage;img.alt=current.name;caption.textContent='你提供的原图 / '+current.name;figure.append(caption,img);root.append(figure);render($('comparison-canvas'),state,image,450);$('reference-caption').textContent=current.source==='generative'?'左侧为主参考图，右侧为依照网格和文字层级规律生成的新构图。字体使用本机近似。':'中间为模板默认排版，右侧为你的当前封面。照片、字体和细节可能与参考不同。';$('reference-dialog').showModal();return;}const keys=state.combination?[state.combination.image,state.combination.text,state.combination.partition,state.combination.shape]:[catalog[state.layout].composition.slice(9)];for(const key of [...new Set(keys)]){const p=observedPresets.find(p=>p.composition===`observed:${key}`);if(!p)continue;const figure=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');img.src=p.referenceImage;img.alt=p.name;caption.textContent=`视频 ${p.time} 秒 / ${p.name}`;figure.append(caption,img);root.append(figure);}render($('comparison-canvas'),state,image,450);$('reference-caption').textContent='左侧为直接截取的视频画面；白色播放按钮、光标和选中框属于播放器／编辑器，未复制到封面。照片取决于你的上传，原字体仍待确认。';$('reference-dialog').showModal();});$('close-reference').addEventListener('click',()=>$('reference-dialog').close());
$('reference-opacity').addEventListener('input',event=>{
 const opacity=Number(event.target.value);
 const overlay=$('reference-baseline').querySelector('.reference-overlay-image');
 if(overlay)overlay.style.opacity=String(opacity/100);
 $('reference-opacity-value').value=opacity+'%';
});
const templateDescriptions={tea:'上图下纸，巨型英文与两侧竖排。',forest:'满版照片，居中粗字与底部品牌。',fields:'上下分区，边角信息与倒置标题。'};
function referenceCanvas(p,width=150){
 const canvas=document.createElement('canvas');
 if(!image)return canvas;
 const [bg,fg,accent]=p.colors||['#f5f0e0','#080a07','#777466'];
 const draft={
  ...Object.fromEntries(masterFields.map(key=>[key,''])),...p.copy,
  ratio:p.ratio||'3:4',layout:p.index,layers:allLayers,font:p.font||'auto',
  fontSize:110,zoom:1,pan:50,panY:50,bg,fg,accent,serial:1
 };
 const sample=sampleImages.get(p.id)||defaultSampleImage||image;
 renderCover(canvas,draft,sample,width,null,samplePhotoImages.get(p.id)||[]);
 return canvas;
}
const thumbnailObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.isIntersecting)continue;
  const card=entry.target;
  thumbnailObserver.unobserve(card);
  const index=Number(card.dataset.mode);
  const preset={...catalog[index],index};
  card.querySelector('canvas')?.replaceWith(referenceCanvas(preset));
  if(preset.backgroundImage||preset.photoAssets?.length)loadPresetSample(preset).then(()=>{
   if(card.isConnected)card.querySelector('canvas')?.replaceWith(referenceCanvas(preset));
  });
 }
},{root:$('layout-list'),rootMargin:'60px'}):null;
$('clear-filter').onclick=()=>{
 $('style-group').value='全部样式';$('style-source').value='全部';$('style-search').value='';showStyles();
};
function showFrequent(){
 const entries=catalog.map((p,index)=>({...p,index})).filter(p=>p.group==='常用封面模板').reverse();
 const root=$('frequent-list');
 root.replaceChildren();
 $('frequent-count').textContent=entries.length+' 款';
 if(!entries.length)return;
 $('frequent-tip').textContent='选择版式，上传照片，修改文字后导出。';
 for(const preset of entries){
  const button=document.createElement('button');
  button.className='template-card';
  button.dataset.mode=preset.index;
  button.disabled=!studioReady;
  const copy=document.createElement('span'),name=document.createElement('strong'),detail=document.createElement('small');
  copy.className='template-copy';
  name.textContent=preset.name;
  detail.textContent=preset.ratio+' · '+preset.photoCount+' 个图片窗口';
  copy.append(name,detail);
  button.append(referenceCanvas(preset),copy);
  button.onclick=()=>{
   selectMode(preset.index,{resetPalette:true,preserveCopy:copyEdited});
   updateActiveStyle();
   if(window.matchMedia('(max-width:850px)').matches)$('preview').scrollIntoView({block:'center'});
  };
  root.append(button);
 }
 updateActiveStyle();
}
function showStyles(){
 if(!$('frequent').hidden)showFrequent();
 thumbnailObserver?.disconnect();
 const entries=filtered(),root=$('layout-list');root.replaceChildren();
 for(const p of entries){
  const b=document.createElement('button');b.dataset.mode=p.index;b.className='template-card';b.setAttribute('aria-label',p.name);b.title=p.name+' · '+(p.note||'点击查看大图');
  const copy=document.createElement('span'),name=document.createElement('strong'),note=document.createElement('small');copy.className='template-copy';name.textContent=p.name;note.textContent=p.source==='generative'?'段落、字号与位置自动生成':['folder','recommendation'].includes(p.source)?p.note:p.source==='master'?templateDescriptions[p.composition.slice(7)]:p.source==='observed'?`视频 ${p.time} 秒`:'基础排版';copy.append(name,note);b.append(thumbnailObserver?document.createElement('canvas'):referenceCanvas(p),copy);root.append(b);thumbnailObserver?.observe(b);
 }
 $('style-count').textContent=`${entries.length} 个样式`+($('style-source').value&&$('style-source').value!=='全部'?' · '+$('style-source').value:'');$('random-style').title=`从当前筛选的 ${entries.length} 个模板中随机，保留文字和背景`;$('random-scope').textContent=`${$('style-group').value} · ${entries.length} 款可选`;$('random-style').disabled=!studioReady||!entries.length;$('generate-six').disabled=!studioReady||(!entries.length&&$('batch-mode').value==='layout');$('random-all').disabled=!studioReady;$('recolor-current').disabled=!studioReady; updateActiveStyle();
 $('clear-filter').hidden=!$('style-search').value&&$('style-source').value==='全部'&&$('style-group').value==='全部样式';
 if(!entries.length){const empty=document.createElement('p');empty.className='style-note';empty.textContent='没有匹配的样式';root.append(empty);}
}
for(const family of styleFamilies){const o=document.createElement('option');o.value=family;o.textContent=family+' · '+familyCount(family);$('style-group').append(o);}
for(const group of ['全部',...groups.filter(g=>g!=='全部')]){const o=document.createElement('option');o.value=group;o.textContent=group;$('style-source').append(o);}
$('style-source').addEventListener('change',showStyles);
$('style-group').addEventListener('change',showStyles);$('style-search').addEventListener('input',showStyles);
$('layout-list').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b){selectMode(b.dataset.mode);if(window.matchMedia('(max-width:850px)').matches)$('preview').scrollIntoView({behavior:'smooth',block:'center'});}});showStyles();
let galleryVersion=0;
$('overview').addEventListener('click',async()=>{if(!image)return;const version=++galleryVersion,root=$('gallery-grid');root.replaceChildren();$('style-gallery').showModal();await document.fonts.ready;for(const entry of filtered()){if(version!==galleryVersion||!$('style-gallery').open)break;const b=document.createElement('button');b.className='gallery-card';await loadPresetSample(entry);if(version!==galleryVersion||!$('style-gallery').open)break;const canvas=referenceCanvas(entry,240);const name=document.createElement('span');name.textContent=entry.name;const note=document.createElement('small');note.textContent=['master','folder','recommendation'].includes(entry.source)?(entry.referenceImage?'有单张参考图':entry.group==='案例封面'?'原创案例版式':'参考重建 · 暂无单张原图'):entry.source==='observed'?`视频 ${entry.time} 秒 · 字体待确认`:'基础版式';b.append(canvas,name,note);b.addEventListener('click',()=>{selectMode(String(entry.index));$('style-gallery').close();});root.append(b);if(root.children.length%8===0)await new Promise(resolve=>requestAnimationFrame(resolve));}});
$('close-gallery').addEventListener('click',()=>$('style-gallery').close());
document.querySelectorAll('[data-ratio]').forEach(b=>b.addEventListener('click',()=>{state.ratio=b.dataset.ratio==='original'?catalog[state.layout].ratio:b.dataset.ratio;edited();}));
$('auto-ink').addEventListener('change',()=>{state.autoInk=$('auto-ink').checked;edited();});
for(const key of [...masterFields,'bg','fg','accent'])$(key).addEventListener('input',()=>{state[key]=$(key).value;if(masterFields.includes(key))copyEdited=true;else{if(key==='fg'){state.autoInk=false;$('auto-ink').checked=false;}delete state.paletteId;state.photoInk=state.accent;updatePaletteName();}edited();});
for(const [id,key,factor,out] of [['font-size','fontSize',1,'font-value'],['title-width','titleWidth',1,'title-width-value'],['zoom','zoom',.01,'zoom-value'],['pan','pan',1,'pan-value'],['pan-y','panY',1,'pan-y-value'],['background-opacity','backgroundOpacity',1,'background-opacity-value']])$(id).addEventListener('input',()=>{state[key]=Number($(id).value)*factor;$(out).value=$(id).value+(id==='font-size'?'':'%');edited();});
async function loadImage(src){const img=new Image(),blob=src instanceof Blob,url=blob?URL.createObjectURL(src):src;try{img.src=url;await img.decode();if(blob)img.historySource=src;return img;}finally{if(blob)URL.revokeObjectURL(url);}}
$('background-upload').addEventListener('change',async()=>{const file=$('background-upload').files[0];$('background-upload').value='';if(!file)return;if(!file.type.startsWith('image/'))return toast('请选择图片文件');const version=++backgroundUploadVersion,url=URL.createObjectURL(file);try{let img=await loadImage(url);img.historySource=file;if(version!==backgroundUploadVersion)return;backgroundImage=img;backgroundName=file.name;state.backgroundOpacity=state.backgroundOpacity??100;sync();edited();toast('自定义背景已添加');}catch{toast('背景图片无法读取，请换一张 JPG 或 PNG');}finally{URL.revokeObjectURL(url);}});
$('remove-background').addEventListener('click',()=>{backgroundUploadVersion++;backgroundImage=null;backgroundName='';sync();edited();toast('背景图已移除');});
$('remove-case-photo').addEventListener('click',()=>{
 if(!userUploaded)return;
 const sample=sampleImages.get(catalog[state.layout].id)||sampleImages.get(masterPresets[0].id)||defaultSampleImage;
 if(!sample)return;
 uploadVersion++;
 image=sample;imageName='示例图';userUploaded=false;
 state.zoom=1;state.pan=50;state.panY=50;
 sync();edited();toast('已移除上传的案例图，恢复模板示例图');
});
$('upload').addEventListener('change',async()=>{const file=$('upload').files[0];$('upload').value='';if(!file)return;if(!file.type.startsWith('image/'))return toast('请选择 JPG、PNG、WebP 等图片文件');const version=++uploadVersion;const url=URL.createObjectURL(file);try{let img=await loadImage(url);img.historySource=file;if(version!==uploadVersion)return;image=img;imageName=file.name;userUploaded=true;if(catalog[state.layout].source==='generative'&&state.freeRoute?.startsWith('case'))state.freePhoto=true;state.zoom=1;state.pan=50;state.panY=50;sync();edited();toast('案例图已替换，可调整裁切');}catch{toast('这张图片无法读取，请换一张 JPG 或 PNG');}finally{URL.revokeObjectURL(url);}});
$('export-quality').addEventListener('change',()=>{state.exportQuality=$('export-quality').value;edited();});
$('export').addEventListener('click',async()=>{if(!image)return toast('背景加载中，请稍后再试');const button=$('export');button.disabled=true;try{try{await loadTitleFont(state.font);}catch{return toast('所选字体未加载，暂时无法按该字体导出');}if(!userUploaded){await loadPresetSample(catalog[state.layout]);if(!userUploaded)image=sampleImages.get(catalog[state.layout].id)||image;}await document.fonts.ready;const output=document.createElement('canvas');const size=currentExportSize();render(output,state,image,size.width);const blob=await new Promise(resolve=>output.toBlob(resolve,'image/png'));if(!blob)throw Error('export');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`Cover-${output.width}x${output.height}-${String(state.serial).padStart(3,'0')}.png`;document.body.append(a);window.xwDownload(a);a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);toast(`已请求下载 PNG · ${output.width} × ${output.height} px${size.limited?' · 已达浏览器尺寸上限':''}`);output.width=1;output.height=1;}catch{toast('当前浏览器无法完成此尺寸导出，请关闭其他页面后重试');}finally{button.disabled=false;}});
try{
 image=await loadImage('./public/example.svg').catch(()=>{
  const fallback=document.createElement('canvas');
  fallback.width=480;fallback.height=640;
  const context=fallback.getContext('2d');
  context.fillStyle='#d8d3c6';context.fillRect(0,0,480,640);
  return loadImage(fallback.toDataURL('image/png'));
 });
 defaultSampleImage=image;$('style-group').value='全部样式';$('style-source').value='全部';selectMode(catalog.findIndex(p=>p.id==='aranya-1'));
 Object.assign(state,{
  title:'光落在日常',subtitle:'让自然光成为空间的一部分',brand:'空间设计案例',
  eyebrow:'SELECTED WORKS',kicker:'光线与材质',right:'01',
  body:'项目档案',metaLeft:'空间观察 / 01\n光线、材质与人的尺度',metaRight:'LIGHT & SPACE'
 });
 sync();studioReady=true;showStyles();}catch{toast('示例图加载失败，请上传自己的照片');}

for(const key of ['title','subtitle','export'])$(key).disabled=false;document.body.dataset.ready='true';const initialSerial=state.serial;
try{const saved=await unpackHistory(await readHistory(),loadImage);if(!history.length){history=saved.entries.filter(e=>catalog[e.state.layout]);if(history.length&&state.serial===initialSerial&&!copyEdited&&!userUploaded&&!backgroundImage){active=saved.active;restoreHistory(active<0?0:active,false);}else showHistory();}}catch{showHistory();}
studioReady=true;showStyles();present=captureDraft();

function enlargeCover(){if(!image)return;render($('large-cover'),state,image,1440);$('large-cover-title').textContent=catalog[state.layout].name;$('cover-dialog').showModal();}
$('enlarge-preview').addEventListener('click',enlargeCover);$('preview').addEventListener('click',()=>{if(!cropMode&&$('image-dialog').hidden)enlargeCover();});$('preview').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();enlargeCover();}});$('close-cover').addEventListener('click',()=>$('cover-dialog').close());

$('case-compose').addEventListener('click',()=>{
 if(!studioReady||!image)return;
 rememberBeforeRandom();
 const {ratio,freeParagraphs,body,font,fontSize,freeRoute}=state;
 const routes=caseRoutes.map((_,i)=>'case'+i).filter(id=>id!==freeRoute);
 const route=routes[Math.floor(Math.random()*routes.length)];
 const next=selectionDraft(catalog.findIndex(p=>p.source==='generative'),{preserveCopy:true,preservePalette:true});
 state={...next,ratio,font,fontSize,freeFold:false,freeRoute:route,freePhoto:userUploaded||!backgroundImage,
  freeParagraphs:freeParagraphs??body??'',freeRules:false,freeTypography:{heading:route==='case2'?'serif':'bold',body:'sans'}};
 mode=String(state.layout);
 sync();edited();remember('案例构图');
 toast(generateComposition(state).name+' · 已保留比例与文案');
});
$('fold-compose').addEventListener('click',()=>{
 if(!studioReady||!image)return;
 rememberBeforeRandom();
 if(catalog[state.layout].source!=='generative'){
  const ratio=state.ratio;
  const paragraphs=state.freeParagraphs||state.body||'';
  selectMode(catalog.findIndex(p=>p.source==='generative'),{preserveCopy:true,preservePalette:true});
  state.ratio=ratio;
  state.freeParagraphs=paragraphs;
 }
 state.freeFold='grid';
 state.freeSeed=Math.floor(Math.random()*2147483647);
 state.serial++;
 sync();edited();remember('折线构图');
 toast('已生成折线构图');
});
$('enter-generative').addEventListener('click',()=>{selectMode(catalog.findIndex(p=>p.source==='generative'));$('style-group').value='自由构图';$('style-source').value='全部';$('style-search').value='';showStyles();});
$('regenerate').addEventListener('click',()=>{rememberBeforeRandom();state.freeSeed=Math.floor(Math.random()*2147483647);if(state.freeShuffleDesign){state=applyGenerativeStyle(state,generativeStyles[Math.floor(Math.random()*generativeStyles.length)]);sync();}state.serial++;edited();remember();toast('已重新构图 · 文案与配色保留');});
$('free-paragraphs').addEventListener('input',()=>{state.freeParagraphs=$('free-paragraphs').value;edited();});
$('free-freedom').addEventListener('input',()=>{state.freeFreedom=Number($('free-freedom').value);$('free-freedom-value').value=state.freeFreedom;edited();});
for(const [id,key] of [['free-rules','freeRules'],['free-photo','freePhoto']])$(id).addEventListener('change',()=>{state[key]=$(id).checked;edited();});

for(const [value,label] of [['auto','随机 · 全部路线'],...caseRoutes.map((name,i)=>['case'+i,'案例 · '+name]),...structureNames.map((label,i)=>[String(i),label])]){const o=document.createElement('option');o.value=value;o.textContent=label;$('free-route').append(o);}
$('free-route').addEventListener('change',()=>{state.freeRoute=$('free-route').value;state.freeFold=false;sync();edited();});$('free-overlay').addEventListener('change',()=>{state.freeOverlay=$('free-overlay').checked;edited();});

for(const p of [{id:'custom',name:'保留当前字体与配色'},...generativeStyles]){const o=document.createElement('option');o.value=p.id;o.textContent=p.name;$('free-design').append(o);}
$('free-design').addEventListener('change',()=>{const p=generativeStyles.find(p=>p.id===$('free-design').value);if(p)state=applyGenerativeStyle(state,p);else{state.freeDesign='custom';state.freeBodyInk=undefined;}sync();edited();});$('free-shuffle-design').addEventListener('change',()=>{state.freeShuffleDesign=$('free-shuffle-design').checked;});

$('photo-matte-color').addEventListener('input',event=>{
 state.photoMatteColor=event.target.value;
 edited();
});
$('sample-photo-matte').addEventListener('click',()=>{
 if(!userUploaded||!image)return;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=9;
 const context=canvas.getContext('2d');
 context.drawImage(image,0,0,9,9);
 const {data}=context.getImageData(0,0,9,9);
 // Use the median of opaque edge samples to avoid a single bright highlight.
 const channels=[[],[],[]];
 for(let y=0;y<9;y++)for(let x=0;x<9;x++){
  if(x>0&&x<8&&y>0&&y<8)continue;
  const offset=(y*9+x)*4;
  if(data[offset+3]<240)continue;
  channels.forEach((channel,index)=>channel.push(data[offset+index]));
 }
 if(!channels[0].length){toast('没有可用的照片边缘颜色');return;}
 state.photoMatteColor='#'+channels.map(values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)].toString(16).padStart(2,'0')).join('');
 $('photo-matte-color').value=state.photoMatteColor;
 edited();toast('已取案例图边缘色');
});
function setImagePanel(open){
 $('image-dialog').hidden=!open;
 document.querySelector('.inspector').hidden=open;
 $('open-images').setAttribute('aria-expanded',String(open));
}
$('open-images').addEventListener('click',()=>setImagePanel($('image-dialog').hidden));
$('close-images').addEventListener('click',()=>{
 setImagePanel(false);
 $('open-images').focus();
});
$('start-image-crop').addEventListener('click',()=>{
 if($('crop-mode').getAttribute('aria-pressed')!=='true')$('crop-mode').click();
});
document.querySelectorAll('[data-jump]').forEach(button=>button.addEventListener('click',()=>{
 if(button.dataset.jump==='inspector')setImagePanel(false);
 document.querySelector('.'+button.dataset.jump).scrollIntoView({block:'start'});
}));

const templateStorageKey='cover-studio:personal-templates';
let savedTemplates=[];
try{
 const stored=JSON.parse(localStorage.getItem(templateStorageKey)||'[]');
 if(Array.isArray(stored))savedTemplates=stored.filter(entry=>catalog.some(p=>p.id===entry?.presetId)&&entry.state);
}catch{}
function updateTemplates(next){
 try{localStorage.setItem(templateStorageKey,JSON.stringify(next));}
 catch{toast('模板未保存，浏览器存储不可用');return false;}
 savedTemplates=next;
 showSavedTemplates();
 return true;
}
function showSavedTemplates(){
 const list=$('saved-templates');
 list.replaceChildren();
 $('saved-template-count').textContent=String(savedTemplates.length);
 if(!savedTemplates.length){
  list.textContent='这个浏览器还没有保存的模板。可在下方选择内置版式。';
  return;
 }
 savedTemplates.forEach((entry,index)=>{
  const row=document.createElement('div');
  const label=document.createElement('span');
  label.className='saved-template-label';
  label.textContent=entry.name;
  if(entry.thumbnail){
   const thumbnail=document.createElement('img');
   thumbnail.src=entry.thumbnail;thumbnail.alt='';thumbnail.width=34;thumbnail.height=44;
   label.prepend(thumbnail);
  }
  const apply=document.createElement('button');
  apply.textContent='应用';
  apply.setAttribute('aria-label','应用模板 '+entry.name);
  apply.addEventListener('click',async()=>{
   if(!studioReady)return;
   const index=catalog.findIndex(p=>p.id===entry.presetId);
   if(index<0)return;
   apply.disabled=true;
   try{
    const preset=catalog[index];
    const assets=entry.id?await templateAssets(entry.id):null;
    if(entry.id&&!assets)throw Error('Missing saved images');
    await loadPresetSample(preset);
    const [photo,background]=await Promise.all([
     assets?.photo?loadImage(assets.photo):null,
     assets?.background?loadImage(assets.background):null
    ]);
    await loadTitleFont(entry.state.font).catch(()=>{});
    rememberBeforeRandom();
    const next=selectionDraft(index,{preserveCopy:!entry.id,resetPalette:true});
    state={...next,...structuredClone(entry.state),layout:index};
    if(entry.id){
     state.photoWindows=assets.photoWindows;
     image=photo||sampleImages.get(preset.id)||defaultSampleImage;
     backgroundImage=background;
     userUploaded=Boolean(assets.userUploaded&&photo);
     imageName=assets.imageName||'示例图';
     backgroundName=assets.backgroundName||'';
    }else if(!userUploaded){
     image=sampleImages.get(preset.id)||defaultSampleImage;
    }
    mode=state.combination?'combine':String(index);
    copyEdited=true;
    sync();edited();showStyles();remember('应用模板');
    toast(entry.id?'已恢复保存的封面':'已应用旧模板的样式');
   }catch{toast('模板读取失败，当前封面已保留');}
   finally{apply.disabled=false;}
  });
  const remove=document.createElement('button');
  remove.textContent='移除';
  remove.setAttribute('aria-label','移除模板 '+entry.name);
  remove.addEventListener('click',()=>{if(updateTemplates(savedTemplates.filter((_,i)=>i!==index))&&entry.id)templateAssets(entry.id,null).catch(()=>{});});
  row.append(label,apply,remove);list.append(row);
 });
}
$('save-template').addEventListener('click',()=>{
 if(!studioReady||!image)return;
 $('template-name').value=(state.title.replace(/\s+/g,' ').trim()||catalog[state.layout].name).slice(0,60);
 $('save-template-dialog').showModal();
 $('template-name').select();
});
$('cancel-template-save').addEventListener('click',()=>$('save-template-dialog').close());
$('save-template-form').addEventListener('submit',async event=>{
 event.preventDefault();
 const name=$('template-name').value.trim();
 if(!name||!image)return;
 const preset=catalog[state.layout];
 const submit=event.submitter;
 submit.disabled=true;
 try{
 const settings=structuredClone(state);
 delete settings.photoWindows;

 const thumb=document.createElement('canvas');
 render(thumb,state,image,100);
 const thumbnail=thumb.toDataURL('image/webp',.74);
 const id=crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 try{
  await templateAssets(id,{
   photo:image.historySource||image.src,background:backgroundImage&&(backgroundImage.historySource||backgroundImage.src),
   userUploaded,imageName,backgroundName,photoWindows:state.photoWindows
  });
 }catch{toast('模板图片未能保存');return;}
 if(updateTemplates([{id,name,presetId:preset.id,state:settings,thumbnail},...savedTemplates])){
  $('saved-templates').parentElement.open=true;
  $('save-template-dialog').close();
  setImagePanel(false);openTool('library');
  toast('已保存到我的模板');
 }else templateAssets(id,null).catch(()=>{});
 }catch{toast('模板保存失败，请重试');}
 finally{submit.disabled=false;}
});
showSavedTemplates();
if(savedTemplates.length)$('saved-templates').parentElement.open=true;

document.querySelectorAll('[data-case-preset]').forEach(button=>button.addEventListener('click',()=>{
 if(!studioReady)return;
 const preset=catalog.find(p=>p.id===button.dataset.casePreset);
 selectMode(catalog.indexOf(preset),{resetPalette:true,preserveCopy:copyEdited});
 $('style-group').value='全部样式';
 $('style-source').value='案例封面';
 $('style-search').value='';
 showStyles();
}));

let cropMode=false;

const preview=$('preview');
$('crop-mode').addEventListener('click',()=>{
 cropMode=!cropMode;
 $('crop-mode').setAttribute('aria-pressed',String(cropMode));
 $('crop-mode').textContent=cropMode?'完成裁切':'拖动裁切';
 preview.classList.toggle('crop-mode',cropMode);
 if(cropMode)toast('拖动预览里的照片调整位置');
});
const clampPosition=value=>Math.round(Math.max(0,Math.min(100,value)));
preview.addEventListener('pointerdown',event=>{
 if(!cropMode||!image||!event.isPrimary||event.button!==0)return;
 const bounds=preview.getBoundingClientRect();
 drag={id:event.pointerId,x:event.clientX,y:event.clientY,pan:state.pan??50,panY:state.panY??50,width:bounds.width,height:bounds.height};
 preview.setPointerCapture(event.pointerId);
});
preview.addEventListener('pointermove',event=>{
 if(drag?.id!==event.pointerId)return;
 state.pan=clampPosition(drag.pan-(event.clientX-drag.x)/drag.width*180);
 state.panY=clampPosition(drag.panY-(event.clientY-drag.y)/drag.height*180);
 $('pan').value=state.pan;$('pan-value').value=state.pan+'%';
 $('pan-y').value=state.panY;$('pan-y-value').value=state.panY+'%';
 edited();
});
preview.addEventListener('lostpointercapture',()=>{drag=null;groupKey=null;});

for(const [id,field] of [['fold-x','foldSplitX'],['fold-y','foldSplitY']]){
 $(id).addEventListener('change',()=>{
  state[field]=Number($(id).value);
  edited();
 });
}

function windowsForCurrent(){
 return (catalog[state.layout]?.elements||[]).map((element,index)=>({element,index}))
  .filter(({element})=>element.type==='photo');
}
function updateWindowControls(){
 const windows=windowsForCurrent(),select=$('photo-window');
 $('photo-window-tools').hidden=windows.length<2;
 if(windowPreset!==catalog[state.layout]?.id){
  windowPreset=catalog[state.layout]?.id;
  selectedWindow=windows[0]?.index??-1;
  select.replaceChildren(...windows.map(({index},i)=>new Option('图窗 '+(i+1),index)));
 }
 select.value=selectedWindow;
 const edit=photoEdits(state)[selectedWindow]||{};
 $('window-photo-name').textContent=edit.file?.name||'使用公共案例图或模板示例';
 $('window-zoom').value=Math.round((edit.zoom??state.zoom??1)*100);
 $('window-pan').value=edit.pan??state.pan??50;
 $('window-pan-y').value=edit.panY??state.panY??50;
}
function setWindowEdit(index,edit){
 const key=catalog[state.layout].id;
 const entries={...photoEdits(state)};
 if(edit)entries[index]=edit;else delete entries[index];
 state.photoWindows={...state.photoWindows,[key]:entries};
 edited();
}
$('photo-window').addEventListener('change',event=>{selectedWindow=Number(event.target.value);updateWindowControls();});
$('window-upload').addEventListener('change',async event=>{
 const file=event.target.files[0];
 event.target.value='';
 if(!file)return;
 const layout=state.layout,index=selectedWindow;
 try{
  const img=await loadImage(file);
  if(layout!==state.layout)return;
  const id=crypto.randomUUID();
  windowImages.set(id,img);
  setWindowEdit(index,{file,id,zoom:1,pan:50,panY:50});
 }catch{toast('这张图片无法读取');}
});
for(const [id,key,divisor] of [['window-zoom','zoom',100],['window-pan','pan',1],['window-pan-y','panY',1]]){
 $(id).addEventListener('input',event=>setWindowEdit(selectedWindow,{...photoEdits(state)[selectedWindow],[key]:Number(event.target.value)/divisor}));
}
$('reset-window').addEventListener('click',()=>setWindowEdit(selectedWindow,null));
$('preview').addEventListener('click',event=>{
 if($('image-dialog').hidden||$('crop-mode').getAttribute('aria-pressed')==='true')return;
 const bounds=event.currentTarget.getBoundingClientRect();
 const x=(event.clientX-bounds.left)/bounds.width,y=(event.clientY-bounds.top)/bounds.height;
 const windows=windowsForCurrent();
 if(windows.length<2)return;
 const hit=windows.reverse().find(({element:e})=>e.circle
  ?((x-e.x)/e.w-.5)**2+((y-e.y)/e.h-.5)**2<=.25
  :x>=e.x&&x<=e.x+e.w&&y>=e.y&&y<=e.y+e.h);
 if(hit){selectedWindow=hit.index;updateWindowControls();}
});
