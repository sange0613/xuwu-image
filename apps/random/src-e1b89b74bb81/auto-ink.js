// Measure the pixels already painted beneath each text run.
const enabled=new WeakSet();
const probes=new WeakMap();
export function enableAutoInk(context,on){if(on)enabled.add(context);else enabled.delete(context);}

const linear=Array.from({length:256},(_,i)=>{
 const v=i/255;
 return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
});
const luminance=(r,g,b)=>.2126*linear[r]+.7152*linear[g]+.0722*linear[b];
export function fillReadableText(c,text,x,y,...rest){
 if(!enabled.has(c)||!text){c.fillText(text,x,y,...rest);return;}
 const metrics=c.measureText(text);
 const matrix=c.getTransform();
 const left=x-metrics.actualBoundingBoxLeft;
 const right=x+metrics.actualBoundingBoxRight;
 const top=y-metrics.actualBoundingBoxAscent;
 const bottom=y+metrics.actualBoundingBoxDescent;
 let probe=probes.get(c);
 if(!probe){
  const canvas=document.createElement('canvas');
  canvas.width=8;canvas.height=2;
  probe=canvas.getContext('2d',{willReadFrequently:true});
  probes.set(c,probe);
 }
 probe.clearRect(0,0,8,2);
 for(let row=0;row<2;row++)for(let col=0;col<8;col++){
  const px=left+(right-left)*(col+.5)/8;
  const py=top+(bottom-top)*(row+.5)/2;
  const sx=Math.max(0,Math.min(c.canvas.width-1,Math.floor(matrix.a*px+matrix.c*py+matrix.e)));
  const sy=Math.max(0,Math.min(c.canvas.height-1,Math.floor(matrix.b*px+matrix.d*py+matrix.f)));
  probe.drawImage(c.canvas,sx,sy,1,1,col,row,1,1);
 }
 const samples=probe.getImageData(0,0,8,2).data;
 const brightness=[];
 for(let i=0;i<samples.length;i+=4)if(samples[i+3]===255)brightness.push(luminance(samples[i],samples[i+1],samples[i+2]));
 if(!brightness.length){c.fillText(text,x,y,...rest);return;}
 const original=c.fillStyle;
 const choices=[original,'#171a16','#fffdf6'].filter(value=>typeof value==='string'&&/^#[\da-f]{6}$/i.test(value));
 function score(color){
  const rgb=color.slice(1).match(/../g).map(channel=>parseInt(channel,16));
  const ink=luminance(...rgb);
  const ratios=brightness.map(bg=>(Math.max(bg,ink)+.05)/(Math.min(bg,ink)+.05)).sort((a,b)=>a-b);
  return ratios[Math.floor(ratios.length*.2)];
 }
 if(!choices.includes(original)||score(original)<4.5){
  c.fillStyle=choices.reduce((best,color)=>score(color)>score(best)?color:best);
 }
 c.fillText(text,x,y,...rest);
 c.fillStyle=original;
}
