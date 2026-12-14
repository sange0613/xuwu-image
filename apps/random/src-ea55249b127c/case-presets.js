const text=(field,x,y,w,h,size,font='sans',color='fg')=>({type:'text',field,x,y,w,h,size,font,color});
const photo=(h)=>({type:'photo',x:0,y:0,w:1,h});
const common={source:'recommendation',group:'案例封面',ratio:'3:4',fields:['title','subtitle','kicker'],copy:{
 title:'光落在日常',subtitle:'把走廊的光引进客厅',kicker:'杭州 · 住宅改造 · 86㎡'
}};
export const casePresets=[
 {...common,id:'case-paper',name:'留白宋体 · 作品集',family:'留白',font:'song',colors:['#f5f1e8','#252720','#a08c6d'],
 note:'上方用全宽主图展示空间，下方用暖白纸面排列标题与项目信息',
 elements:[photo(.64),text('title',.075,.704,.85,.095,.086,'serif'),text('subtitle',.075,.815,.85,.045,.034),text('kicker',.075,.925,.85,.035,.023)]},
 {...common,id:'case-full',name:'满版粗黑 · 案例封面',family:'图文',font:'bold',colors:['#282b26','#fffdf6','#d4c6a7'],
 note:'满版照片保留空间主体，左上对齐大标题，底部标注项目信息',
 elements:[photo(1),{type:'gradient',x:0,y:0,w:1,h:.47,colors:['#101410c9','#10141000']},text('title',.065,.10,.87,.206,.128,'bold','photoInk'),text('subtitle',.065,.326,.87,.052,.034,'sans','photoInk'),{type:'gradient',x:0,y:.79,w:1,h:.21,colors:['#10141000','#101410b3']},text('kicker',.065,.917,.87,.04,.024,'sans','photoInk')]},
 {...common,id:'case-bauhaus',name:'包豪斯 · 建筑图文',family:'网格',font:'geometric',colors:['#eee9de','#192125','#bd3c2d'],
 note:'建筑摄影、非对称网格与朱红圆形，标题和案例信息各有独立空间',
 copy:{title:'空间的尺度',subtitle:'光线如何组织一间房',kicker:'杭州 · 住宅改造 · 86㎡'},
 elements:[
  {type:'circle',x:.075,y:.057,w:.108,h:.081,color:'accent'},
  {type:'rule',x:.23,y:.098,w:.694,h:0,color:'fg',lineWidth:.002},
  text('title',.075,.163,.85,.126,.114,'bold'),
  text('subtitle',.08,.295,.84,.05,.037),
  {type:'photo',x:.21,y:.378,w:.715,h:.452},
  {type:'rect',x:.075,y:.378,w:.085,h:.237,color:'accent'},
  {type:'rect',x:.075,y:.776,w:.085,h:.054,color:'fg'},
  {type:'rule',x:.075,y:.874,w:.85,h:0,color:'fg',lineWidth:.002},
  text('kicker',.075,.913,.85,.043,.031)
 ]}
];
