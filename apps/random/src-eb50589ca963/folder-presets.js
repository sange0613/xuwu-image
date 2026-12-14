import {folderA} from './folder-a.js';
import {folderB} from './folder-b.js';
export const folderPresets=[...folderA,...folderB].map(p=>({...p,source:'folder',group:'文件夹参考',font:'auto',composition:p.id,referenceImage:p.referenceImage.startsWith('./public/')?p.referenceImage:'./public'+p.referenceImage,credit:'用户压缩包参考 · 作者未核实'}));

// The Araki reference includes a black surround and an inset paper cover.
const araki=folderPresets.find(p=>p.id==='folder-23');
araki.ratio='1500:1994';
araki.elements=[
 {type:'rect',x:0,y:0,w:1,h:1,color:'fg'},
 {type:'rect',x:.12,y:.092,w:.76,h:.775,color:'bg'},
 ...araki.elements.map(element=>{
  if(!Number.isFinite(element.x)||!Number.isFinite(element.y))return element;
  return {...element,x:.12+element.x*.76,y:.092+element.y*.775,
   w:element.w===undefined?undefined:element.w*.76,h:element.h===undefined?undefined:element.h*.775,
   size:element.size===undefined?undefined:element.size*.76};
 })
];

// Bounds of the visible title, in reference-canvas coordinates.
const referenceTitles={
 'folder-01':{title:[[.073,.116,.818,.067],[.073,.190,.560,.063]]},
 'folder-02':{title:[[.105,.071,.79,.037]]},
 'folder-04':{title:[[.405,.043,.417,.111]],subtitle:[[.173,.164,.594,.094]]},
 'folder-05':{title:[[.024,.371,.216,.033]]},
 'folder-09':{title:[[.074,.069,.221,.071],[.074,.153,.114,.068],[.074,.230,.341,.073]]},
 'folder-17':{title:[[.043,.258,.69,.096],[.043,.385,.31,.094],[.043,.492,.40,.092]]},
 'folder-22':{title:[[.029,.282,.52,.073],[.029,.369,.29,.058],[.029,.439,.49,.072],[.029,.511,.24,.066],[.029,.581,.68,.057]]},
 'folder-06':{title:[[.045,.137,.493,.13],[.045,.270,.405,.123]]},
 'folder-07':{title:[[.163,.198,.478,.074]],subtitle:[[.435,.365,.397,.074]]},
 'folder-08':{title:[[.104,.122,.771,.08]]},
 'folder-11':{title:[[.043,.033,.207,.061]],subtitle:[[.347,.033,.598,.061]]},
 'folder-12':{title:[[.095,.061,.65,.038],[.095,.101,.541,.04]]},
 'folder-13':{title:[[.055,.058,.884,.168]]},
 'folder-14':{title:[[.038,.515,.915,.386]]},
 'folder-15':{title:[[.244,.041,.511,.046],[.238,.094,.524,.044]]},
 'folder-16':{title:[[.042,.118,.727,.101],[.042,.226,.776,.106]]},
 'folder-18':{title:[[.557,.034,.428,.069],[.557,.108,.372,.065]]},
 'folder-19':{title:[[.501,.043,.478,.079],[.62,.124,.359,.065]]},
 'folder-20':{title:[[.034,.032,.58,.083],[.12,.119,.59,.088],[.09,.211,.58,.079]]},
 'folder-21':{title:[[.033,.098,.387,.127]]},
 'folder-24':{title:[[.017,.016,.39,.058],[.017,.075,.49,.057],[.017,.137,.27,.054],[.017,.193,.49,.067]]}
};
for(const preset of folderPresets){
 const fields=referenceTitles[preset.id];
 if(!fields)continue;
 preset.elements=preset.elements.flatMap(element=>{
  const rows=element.type==='text'&&fields[element.field];
  if(!rows||element.rotate||element.vertical||element.charIndex!==undefined)return [element];
  const expected=String(preset.copy[element.field]||'').split('\n').length;
  if(rows.length!==expected)return [element];
  return rows.map(([x,y,w,h],index)=>({...element,x,y,w,h,inkBox:true,
   stretch:false,lineIndex:rows.length===1?undefined:index}));
 });
}

const referenceWindows={
 'folder-03':[[.365,.405,.561,.535]],
 'folder-10':[[.14,.102,.724,.79]],
 'folder-12':[[0,.571,1,.429]],
 'folder-18':[[.235,.35,.55,.55]],
 'folder-22':[[.305,.037,.630,.441],[.053,.505,.622,.435]]
};
for(const preset of folderPresets){
 let slot=0;
 for(const element of preset.elements){
  if(element.type==='photo'){
   const bounds=referenceWindows[preset.id]?.[slot++];
   if(bounds){
    const [x,y,w,h]=bounds;
    Object.assign(element,{x,y,w,h});
   }
  }
  if(element.type==='text'&&element.field==='title'&&element.charIndex!==undefined){
   element.inkTop=true;
  }
  if(element.type==='text'&&element.field==='title'&&preset.id==='folder-03'){
   element.inkTop=true;
   element.x=-.435;
   element.y=.448;
  }
 }
}
