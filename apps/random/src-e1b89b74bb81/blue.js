// Optical bounds in a 256 × 342 reference frame. Coordinates anchor visible ink.
import {fillReadableText} from './auto-ink.js';
import {resolveTypography} from './typography.js';
const copy={title:'One More Version',subtitle:'Bring a page you never finished.\nWe’ll print it, take it apart and\nput it back together.',brand:'Room 03\nEast Wing',eyebrow:'A / 03     OPEN STUDIO',kicker:'12 DEC 2026',fineprint:'14:00 – 19:00    /    FREE ENTRY'};
const box=field=>(x,y,w,h,align='left')=>({field,x,y,w,h,align});
const A=box('eyebrow'),D=box('kicker'),F=box('fineprint'),B=box('brand'),S=box('subtitle');
const head=[A(10,12,72,5),D(246,12,40,5,'right')],foot=[B(11,317,46,20),F(246,330,88,5,'right')];
const stack=(x,y,w,h,align)=>[0,1,2].map(i=>[x,y+i*h,w,h*.89,align]);
const designs=[
 ['低位刊头',[[10,233,233,43],[9,282,198,50]],...head,S(11,176,140,30),B(246,178,44,18,'right'),F(11,218,89,5)],
 ['错位三段',[[10,11,120,53],[250,136,139,50,'right'],[8,272,217,55]],S(246,79,136,29,'right'),B(10,187,65,25),A(10,240,80,5),D(246,240,44,5,'right'),F(10,254,97,5)],
 ['通栏留白',[[11,16,234,25]],A(11,53,58,4),D(246,53,33,4,'right'),S(11,78,194,41),...foot],
 ['地点居中',stack(128,11,55,19,'center'),B(128,117,220,98,'center'),F(128,230,79,5,'center'),D(128,241,46,6,'center'),S(128,266,117,25,'center'),A(128,322,66,5,'center')],
 ['左上递减',[[10,13,76,34],[10,53,93,34],[9,98,105,28]],A(138,15,66,5),D(138,27,36,5),S(138,62,97,21),B(138,199,102,46),F(138,322,88,5)],
 ['日期主视觉',stack(11,232,77,27),A(10,13,66,5),D(10,43,225,29),S(10,104,146,31),B(245,268,50,20,'right'),F(246,323,88,5,'right')],
 ['右上齐边',[[250,21,137,59,'right'],[250,90,163,59,'right'],[247,158,221,56,'right']],D(11,12,40,5),A(247,12,72,5,'right'),S(247,249,137,29,'right'),B(247,309,40,17,'right'),F(11,322,88,5)],
 ['交替散点',[[11,16,59,26],[247,143,71,26,'right'],[10,302,101,26]],A(247,22,66,5,'right'),D(247,34,37,5,'right'),S(11,94,116,24),B(11,216,43,17),F(247,322,79,5,'right')],
 ['正文主视觉',[[10,12,126,13]],A(247,18,59,5,'right'),D(11,64,48,6),S(10,126,234,52),B(11,287,76,34),F(247,316,88,5,'right')],
 ['对角双栏',stack(10,12,169,51),A(85,228,66,5),D(85,240,37,5),S(85,262,146,31),B(85,312,38,16),F(246,323,79,5,'right')],
 ['首词放大',[[10,21,220,97],[11,127,61,22],[10,154,85,22]],...head,S(246,227,136,29,'right'),...foot],
 ['中轴序列',[[128,18,70,30,'center'],[128,123,83,31,'center'],[128,229,118,31,'center']],A(128,68,73,5,'center'),D(128,81,40,5,'center'),S(128,174,117,25,'center'),B(128,279,40,17,'center'),F(128,320,88,5,'center')],
 ['斜向阶梯',[[247,14,72,32,'right'],[135,66,88,32,'center'],[10,117,123,32]],A(10,187,73,5),D(10,200,40,5),S(245,236,155,34,'right'),...foot],
 ['上下夹页',[[11,21,239,45],[8,271,217,55]],A(11,82,65,5),D(246,82,36,5,'right'),S(11,222,126,27),B(246,225,40,17,'right'),F(11,255,88,5)],
 ['中词放大',[[128,72,43,19,'center'],[128,107,211,76,'center'],[128,194,91,23,'center']],A(128,16,65,5,'center'),S(128,239,116,25,'center'),B(128,278,40,17,'center'),D(11,325,40,5),F(246,325,88,5,'right')],
 ['边角微字',stack(12,13,58,16),A(246,17,58,5,'right'),D(246,28,32,5,'right'),S(246,252,126,27,'right'),...foot]
];
export const bluePresets=designs.map(([name,slots,...details],i)=>({
 id:'blue-'+(i+5),name:'蓝字 '+String(i+5).padStart(2,'0')+' · '+name,group:'蓝字留白',family:'蓝字留白',source:'recommendation',
 ratio:'3:4',colors:['#ffffff','#2062c3','#144794'],font:'auto',copy,fields:Object.keys(copy),slots,details,elements:[],
 note:'主标题可用回车指定分段。品牌文字对应地点，落款对应日期，右侧小字对应时间。上传背景图可铺满画布'
}));
export function splitTitle(text,n){
 const lines=text.trim().split('\n');
 if(lines.length>1)return [...lines.slice(0,n-1),lines.slice(n-1).join(' ')].filter(Boolean);
 const words=text.trim().split(/\s+/),units=words.length>1?words:Array.from(text.trim());
 const count=Math.min(n,units.length);
 return Array.from({length:count},(_,i)=>units.slice(Math.ceil(i*units.length/count),Math.ceil((i+1)*units.length/count)).join(words.length>1?' ':''));
}
export function renderBlue(c,s,W,H,p){
 const parts=splitTitle(s.title,p.slots.length);
 const type=s.font&&s.font!=='auto'?resolveTypography(s.font,s.layout):null;
 c.save();c.scale(W/256,H/342);c.fillStyle=s.fg;c.textBaseline='alphabetic';c.textAlign='left';
 function draw({x,y,w,h,align},value,title=false){
  if(!value?.trim())return;
  const lines=value.trim().split('\n');
  const font=title&&type;
  c.font=(font?.weight||400)+' 100px '+(font?.family||'"Helvetica Neue", Arial, "PingFang SC", sans-serif');
  c.letterSpacing=title?'-6px':'-2px';
  const metrics=lines.map(t=>c.measureText(t));
  const width=Math.max(1,...metrics.map(m=>m.actualBoundingBoxLeft+m.actualBoundingBoxRight));
  const top=Math.max(...metrics.map(m=>m.actualBoundingBoxAscent)),bottom=Math.max(...metrics.map(m=>m.actualBoundingBoxDescent));
  const step=top+bottom+9;
  const aspect=(H/342)/(W/256);
  const scale=Math.min(h*aspect/(step*lines.length-9),w/width);
  const factor=title?(s.fontSize||110)/110:1;
  const anchor=align==='right'?1:align==='center'?.5:0;
  const sx=Math.min((anchor===1?x:anchor===0?256-x:2*Math.min(x,256-x))/width,scale*factor*(title?(s.titleWidth??100)/100:1));
  c.save();c.translate(x,y);c.scale(sx,scale*factor/aspect);
  lines.forEach((line,i)=>{const m=metrics[i];fillReadableText(c,line,m.actualBoundingBoxLeft-anchor*(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),top+i*step);});
  c.restore();
 }
 p.slots.forEach((slot,i)=>draw(box('title')(...slot),parts[i],true));
 for(const detail of p.details)draw(detail,s[detail.field]);
 c.restore();
}
