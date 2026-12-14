// A seeded grid generator: vary composition first, then typography within safe boxes.
export const generativePreset={id:'generative-grid',source:'generative',group:'随机构图',name:'文字网格 · 随机构图',ratio:'3:4',font:'bold',colors:['#faf8ef','#171916','#7c8678'],referenceImage:'https://i.pinimg.com/736x/cd/41/08/cd410813651d36be3cea40e4bd3b2253.jpg',copy:{title:'不稳定边界\nUNSTABLE BOUNDARY',subtitle:'艺术家个展 / SOLO EXHIBITION',brand:'韩冰 / HAN BING b.1986',kicker:'2020.01.11 → 2020.03.10',freeParagraphs:'地址：上海市莫干山路50号\n17号楼2楼202室\n\n主办方：天线空间\nORGANIZER: ANTENNA SPACE\n\n边界之间，观看与被观看。\nBetween boundaries, seeing and being seen.'}};
export function seeded(seed){let n=(Number(seed)||1)>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export const structureNames=['紧密信息栈','双栏错位','分段阶梯','边角平衡','横纵交错','大字与小注','倾斜信息块','双色叠印','黑白字格','圆形与图文'];
const foldRoutes=[
 ['阶梯错位','yxyx'],['侧栏折返','xyyx'],['横贯刊头','yyxx'],
 ['对角留白','xxyy'],['上下换轴','yxxx'],['左右对页','xyxy'],
 ['低位大字','yxyy',{x:.07,y:.23,w:.86,h:.69,reverse:true,share:.52}],
 ['窄边竖签','xyyy',{x:.065,y:.08,w:.87,h:.84,share:.72,rail:true}],
 ['上角悬置','yxyx',{x:.17,y:.065,w:.76,h:.65,reverse:false,share:.55}],
 ['底边横带','yyxy',{x:.065,y:.08,w:.87,h:.84,reverse:false,share:.74}],
 ['双翼夹空','xyxx',{x:.065,y:.12,w:.87,h:.77,share:.5,gap:.14}],
 ['中段断开','yxyx',{x:.07,y:.07,w:.86,h:.86,share:.48,gap:.17}]
];

function gridFolds(s){
 const seed=s.freeSeed??3011,random=seeded(seed);
 function cuts(setting){
  const first=setting?Number(setting)/100:.29+random()*.4;
  const rest=.30+random()*.38;
  return [.065,.065+.87*first,.065+.87*(first+(1-first)*rest),.935];
 }
 const xs=cuts(s.foldSplitX),ys=cuts(s.foldSplitY);
 const paragraphs=String(s.freeParagraphs??'').split(/\n\s*\n/).filter(value=>value.trim());
 const blocks=[['title',s.title],['subtitle',s.subtitle],['name',s.brand],['date',s.kicker],
  ...paragraphs.slice(0,5).map((value,i)=>['paragraph',i===4?paragraphs.slice(4).join('\n\n'):value])]
  .filter(([,value])=>String(value??'').trim());
 const flipX=random()<.5,flipY=random()<.5;
 const corners=[[0,0],[2,1],[1,2],[0,2],[2,0],[1,0],[0,1],[1,1],[2,2]];
 const items=blocks.map(([kind,value],i)=>{
  const [col,row]=corners[i],x=flipX?2-col:col,y=flipY?2-row:row;
  const sideways=i===1||i>1&&i%3===0;
  return {kind,value:String(value),x:xs[x]+.009,y:ys[y]+.009,
   w:xs[x+1]-xs[x]-.018,h:ys[y+1]-ys[y]-.018,
   rotate:sideways?(flipX?-90:90):0,align:flipX?'right':'left',
   size:kind==='title'?.15:kind==='name'?.063:.044};
 });
 return {name:'多段交点',items,rules:false,seed};
}
export function generateFoldComposition(s){
 if(s.freeFold==='grid')return gridFolds(s);
 const seed=s.freeSeed??3011;
 const random=seeded(seed);
 random();
 const family=Math.floor(random()*foldRoutes.length);
 const [name,axes,profile={}]=foldRoutes[family];
 const mirror=random()<.5;
 const reverse=random()<.5;
 const variation=(s.freeFreedom??65)/100;
 const sections=String(s.freeParagraphs??'').split(/\n\s*\n/).map(value=>value.trim()).filter(Boolean);
 const blocks=[['title',s.title],['subtitle',s.subtitle],['name',s.brand],['date',s.kicker],
  ...sections.slice(0,6).map((value,i)=>['paragraph',i===5?sections.slice(5).join('\n\n'):value])]
  .filter(([,value])=>String(value??'').trim());
 const items=[];
 function place(content,box,depth=0){
  if(!content.length)return;
  if(content.length===1){
   const [kind,value]=content[0];
   const sideways=kind!=='title'&&(profile.rail||items.length===1||(box.h>box.w*1.25&&kind!=='paragraph'));
   items.push({...box,kind,value:String(value),rotate:sideways?(mirror?-90:90):0,
    align:mirror?'right':'left',size:kind==='title'?.16:kind==='name'?.065:.041});
   return;
  }
  let axis=axes[depth%axes.length];
  if(box.w<.23)axis='y';
  if(box.h<.20)axis='x';
  const length=axis==='x'?'w':'h';
  const gap=depth===0&&profile.gap!==undefined?profile.gap:.026+random()*.014;
  const split=depth===0&&content[0][0]==='title'?1:Math.ceil(content.length/2);
  const randomShare=(depth===0&&split===1?(profile.share??.46):split/content.length)+(random()-.5)*.15*variation;
  const setting=Number(axis==='x'?s.foldSplitX:s.foldSplitY);
  const flip=axis==='x'?mirror:(profile.reverse??reverse)&&depth===0;
  const ratio=Math.max(.30,Math.min(.70,setting/100));
  const share=setting?(flip?1-ratio:ratio):randomShare;
  const firstSize=(box[length]-gap)*share;
  const secondSize=box[length]-gap-firstSize;
  const first={...box,[length]:firstSize,[axis]:box[axis]+(flip?secondSize+gap:0)};
  const second={...box,[length]:secondSize,[axis]:box[axis]+(flip?0:firstSize+gap)};
  place(content.slice(0,split),first,depth+1);
  place(content.slice(split),second,depth+1);
 }
 place(blocks,{x:profile.x??.065,y:profile.y??.065,w:profile.w??.87,h:profile.h??.87});
 return {family,name:'折线 · '+name,items,rules:false,seed};
}
export function generateComposition(s){
 if(/^case[0-3]$/.test(s.freeRoute)&&!s.freeFold)return casePlan(s);
 if(s.freeFold)return generateFoldComposition(s);
 const r=seeded(s.freeSeed??3011),pick=n=>Math.floor(r()*n),freedom=(s.freeFreedom??65)/100,family=s.freeRoute!==undefined&&s.freeRoute!=='auto'?Math.max(0,Math.min(9,Number(s.freeRoute))):pick(10),m=.05,gap=.026;
 const sections=String(s.freeParagraphs??'').split(/\n\s*\n/).map(t=>t.trim()).filter(Boolean);
 // Each paragraph stays whole. At most eight boxes; extra paragraphs share the last box.
 const paragraphs=sections.length>8?[...sections.slice(0,7),sections.slice(7).join('\n\n')]:sections;
 if(s.freePhoto)paragraphs.splice(pick(paragraphs.length+1),0,null);
 const items=[];const add=(kind,value,x,y,w,h,size,align='left',extra={})=>{if(String(value||'').trim())items.push({kind,value:String(value),x,y,w,h,size,align,...extra});};
 const titleH=.14+r()*.055*freedom;
 const titleW=family===2?.72+r()*.18:.9,titleX=family===2&&pick(2)? .95-titleW:m;
 add('title',s.title,titleX,family===5?.70:m,titleW,family===5?.14:titleH,.105+r()*.035*freedom,pick(3)===0?'right':'left');
 let top=family===5?m:m+titleH+gap;
 if(family===0){
  for(const [kind,value] of [['name',s.brand],['subtitle',s.subtitle],['date',s.kicker]]){if(!value)continue;const h=kind==='name'?.074:.058;add(kind,value,m,top,.9,h,kind==='name'?.061:.045,pick(3)===0?'right':'left');top+=h+gap*.6;}
  const step=Math.min(.11,(.84-top)/Math.max(paragraphs.length,1));paragraphs.forEach((value,i)=>{const h=Math.max(.02,step-gap*.5);if(value===null)items.push({kind:'photo',x:m,y:top+i*step,w:.9,h});else add('paragraph',value,m,top+i*step,.9,h,.041-r()*.012,pick(3)===0?'right':'left');});
 }else{
  add('name',s.brand,m,top,.9,.058,.05,pick(2)?'left':'right');top+=.058+gap;
  add('subtitle',s.subtitle,m,top,.58,.048,.024);add('date',s.kicker,.67,top,.28,.048,.024,'right');top+=.048+gap*1.8;
  const count=paragraphs.length,rows=Math.max(1,Math.ceil(count/(family===2||family===5||family===7?1:2))),available=(family===5?.67:.83)-top;
  const step=available/rows;
  paragraphs.forEach((value,i)=>{
   let x=m,w=.9,y=top+i*step,h=step-gap,size=.042,align='left',rotate=0;
   if(family===1){x=m+(i%2)*.475;y=top+Math.floor(i/2)*step;w=.425;size=.029+r()*.014*freedom;}
   if(family===2){w=.55+r()*.28*freedom;x=i%2?.95-w:m;size=.025+r()*.025*freedom;align=i%2?'right':'left';}
   if(family===3){x=m+(i%2)*.52;y=top+Math.floor(i/2)*step;w=.38;align=i%2?'right':'left';size=.025+r()*.012;}
   if(family===4){x=m+(i%2)*.5;y=top+Math.floor(i/2)*step;w=.4;size=.033;rotate=i===count-1&&count>1?90:0;}
   if(family===5){w=i===0?.9:.52;x=i===0?m:.95-w;size=i===0?.065:.025;align=i===0?'left':'right';}
   if(family===6){x=m+(i%2)*.49;y=top+Math.floor(i/2)*step;w=.41;size=.028+r()*.028*freedom;rotate=(r()-.5)*30*freedom;}
   if(family===7){x=m+(i%2)*.14;y=top+i*step;w=.76;size=i%2?.035:.052;}
   if(family===8){x=m+(i%2)*.47;y=top+Math.floor(i/2)*step;w=.43;size=.03+r()*.025;}
   if(family===9){x=m+(i%2)*.49;y=top+Math.floor(i/2)*step;w=.40;size=.031;}
   if(value===null)items.push({kind:'photo',x,y,w,h:Math.max(.025,h)});else add('paragraph',value,x,y,w,Math.max(.025,h),size,align,{rotate,index:i,ink:family===7&&i%2?'accent':family===8&&i%2?'bg':undefined,background:family===8&&i%2?'fg':undefined});
  });
 }
 // A quiet footer shares the same outer edges; no extra invented copy.
 if(s.brand)add('footer',s.brand,m,.925,.9,.025,.014,'right');
 if(family===7&&s.freeOverlay&&s.kicker)items.push({kind:'overlay',value:s.kicker,x:.08,y:.20,w:.84,h:.32,size:.055,ink:'accent',rotate:-8});
 if(family===9)items.unshift({kind:'circle',x:.52,y:.76,w:.37,h:.15});
 return {family,name:structureNames[family],items,rules:s.freeRules!==false,seed:s.freeSeed??3011};
}

// Case covers use the photo as the primary grid, with a shared caption baseline.
export const caseRoutes=['刊头大图','侧栏画册','底部题签','错位图录'];
function casePlan(s){
 const seed=s.freeSeed??3011,r=seeded(seed);
 const route=Number(s.freeRoute.slice(4)),items=[];
 const [a,b]=(s.ratio||"3:4").split(':').map(Number),wide=a>b;
 const shift=(r()-.5)*.1*(s.freeFreedom??65)/65;
 const m=.055,span=1-2*m;
 const add=(kind,value,x,y,w,h,size,align='left',extra={})=>{
  if(String(value??'').trim())items.push({kind,value:String(value),x,y,w,h,size,align,...extra});
 };
 const title=(x,y,w,h)=>add('title',s.title,x,y,w,h,.155);
 const photo=(x,y,w,h)=>{if(s.freePhoto!==false)items.push({kind:'photo',x,y,w,h});};
 const note=(x,y,w,h)=>add('subtitle',s.subtitle,x,y,w,h,.034);
 const body=(x,y,w,h)=>add('paragraph',s.freeParagraphs?.trim(),x,y,w,h,.021);
 const foot=(y)=>{
  add('name',s.brand,m,y,.51,.045,.021);
  add('date',s.kicker,.58,y,.365,.045,.021,'right');
 };
 if(wide&&route===0){
  title(m,.065,.58,.217);
  note(.67,.075,.275,.106);
  body(.67,.20,.275,.085);
  photo(0,.32+shift*.32,1,.51-shift*.32);
  foot(.887);
 }else if(route===1||wide){
  const edge=(wide?.38:.36)+shift;
  const right=route===2||route===3;
  const x=right?1-edge:m,w=edge-m,px=right?0:edge+.035,pw=1-edge-.035;
  const inset=route===3?.045:0;
  photo(px+inset,inset,pw-2*inset,1-inset*2);
  add('name',s.brand,x,m,w,.06,.022);
  title(x,route===2?.35:.16,w,.32);
  note(x,route===2?.69:.51,w,.09);
  body(x,route===2?.15:.65,w,.17);
  add('date',s.kicker,x,.89,w,.055,.02);
 }else if(route===0){
  const y=.29+shift;
  title(m,m,span,y-.14);
  note(m,y-.073,span,.055);
  photo(0,y,1,.81-y);
  body(m,.835,span,.054);
  foot(.91);
 }else if(route===2){
  const y=.54+shift;
  photo(0,0,1,y);
  title(m,y+.026,span,.15);
  note(m,y+.19,span,.048);
  body(m,y+.246,span,.042);
  foot(.93);
 }else{
  const x=.215+shift;
  add('name',s.brand,m,m,.52,.048,.023);
  add('date',s.kicker,.59,m,.355,.048,.021,'right');
  photo(x,.13,1-x-m,.49);
  add('subtitle',s.subtitle,m,.13,.056,.49,.029,'right',{rotate:-90});
  title(m,.65,span,.16);
  body(x,.835,1-x-m,.11);
 }
 return {seed,name:'案例 · '+caseRoutes[route],family:s.freeRoute,items,rules:false,editorial:true};
}
