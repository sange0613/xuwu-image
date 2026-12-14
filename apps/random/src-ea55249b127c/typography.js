export const typography={
 'zijian-smiley':{family:'"Smiley Sans", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-huiwen-mincho':{family:'"Huiwen Mincho", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-qiji-combo':{family:'"Zijian Qiji", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-kinghwa-oldsong':{family:'"Zijian KingHwa", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-chill-fangsong':{family:'"Zijian Chill Fangsong", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-dream-serif':{family:'"Zijian Dream Serif", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-zhuque-fangsong':{family:'"Zijian Zhuque", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-danya-mincho':{family:'"Zijian Danya", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-genwan-mincho':{family:'"Zijian GenWan", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-jyunsai-kaai':{family:'"Zijian Jyunsai", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-nano-oldsong-a':{family:'"Zijian Nano OldSong", "PingFang SC", "Songti SC", sans-serif',weight:'400'},
 'zijian-siyin-song':{family:'"Zijian Siyin", "PingFang SC", "Songti SC", sans-serif',weight:'400'},

 song:{family:'"Source Han Serif SC", "Noto Serif CJK SC", "Songti SC", SimSun, serif',weight:'600'},
 kai:{family:'"Kaiti SC", KaiTi, "Songti SC", serif',weight:'400'},
 geometric:{family:'"Avenir Next", "Century Gothic", "PingFang SC", sans-serif',weight:'700'},
 humanist:{family:'"Gill Sans", "Microsoft YaHei", "PingFang SC", sans-serif',weight:'500'},
 rounded:{family:'"Arial Rounded MT Bold", "Yuanti SC", "PingFang SC", sans-serif',weight:'500'},
 editorial:{family:'"Bodoni Moda", "Didot", "Songti SC", serif',weight:'400'},
 light:{family:'"Helvetica Neue", "PingFang SC", sans-serif',weight:'200'},
 bold:{family:'"Source Han Sans SC", "Noto Sans CJK SC", "Helvetica Neue", "PingFang SC", sans-serif',weight:'800'},
 condensed:{family:'"Arial Narrow", "PingFang SC", sans-serif',weight:'700'},
 script:{family:'"Snell Roundhand", "Kaiti SC", "Songti SC", cursive',weight:'400'},
 mono:{family:'"Menlo", "PingFang SC", monospace',weight:'400'}
};
const defaults=['editorial','editorial','bold','editorial','bold','editorial','light','bold','condensed'];
export function resolveTypography(key='auto',layout=0){return typography[key]||typography[defaults[layout]||'editorial'];}
function luminance(hex){const rgb=hex.replace('#','').match(/.{2}/g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
export function paperInk(bg,preferred,alternate){const lum=luminance(bg),contrast=color=>{const other=luminance(color);return (Math.max(lum,other)+.05)/(Math.min(lum,other)+.05);};if(contrast(preferred)>=3)return preferred;return [alternate,'#222530','#eee2c4'].sort((a,b)=>contrast(b)-contrast(a))[0];}
