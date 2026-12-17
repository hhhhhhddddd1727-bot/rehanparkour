// Location titles never consume input or pause the simulation.
const zh=[
['第一章 · 古代神庙','雨蚀之门','越过峡谷，逃出古遗迹。'],
['第二章 · 竹林','溪上栈道','沿山溪穿过竹海。'],
['第三章 · 废弃学校','最后一声铃','穿过空荡教室与庭院。'],
['第四章 · 地下地牢','废弃水闸','从旧牢廊下探入地下闸室。'],
['第五章 · 火山遗迹','余烬隘口','穿过火山岩与熔毁的古桥。'],
['第六章 · Jayden 领域','青铜天文台','跑过倾斜的青铜天文台。']];
const en=[
['CHAPTER I · ANCIENT TEMPLE','The Rainworn Gate','Cross the gorge. Outrun what woke beneath.'],
['CHAPTER II · BAMBOO FOREST','Over the Stream','Follow the raised walk into the bamboo.'],
['CHAPTER III · ABANDONED SCHOOL','The Last Bell','Find a way through the empty wings and courtyards.'],
['CHAPTER IV · UNDERGROUND DUNGEON','The Silted Sluice','Descend from the old cells into the floodworks.'],
['CHAPTER V · VOLCANIC RUINS','The Ember Pass','Cross the ancient bridges before the pass gives way.'],
['CHAPTER VI · JAYDEN’S DOMAIN','The Bronze Observatory','Run beneath the broken wheels of the bronze observatory.']];
const extra=[
 ['运河集市','水城商街','踩过桥头石板与运河码头。','Canal Market','The Water Street','Follow the quay past bridges and market stalls.'],
 ['玻璃温室','玻璃屋脊','沿植物长廊穿过藤蔓门架。','Glass Conservatory','Under Glass','Slip through the greenhouses and their iron frames.'],
 ['雪封铁路','雪夜列车','穿过山谷中的旧铁路线。','Snowbound Rail','The White Line','Follow the frozen tracks through a mountain rail cut.'],
 ['发条铸造厂','黄铜齿轮','避开压机，跑过火炉与传动轴。','Clockwork Foundry','The Brassworks','Keep moving past furnaces, gears, and iron presses.'],
 ['沉船海岸','破帆码头','沿风暴来临前的木栈道跑。','Shipwreck Coast','The Broken Mast','Cross the storm-battered wharves beneath wrecked sails.'],
 ['赤岩峡谷','断崖石柱','穿过红色岩柱与风蚀石桥。','Red Rock Canyon','The Red Narrows','Cut between sandstone spires and eroded arches.'],
 ['霓虹天台','雨中天际线','穿越楼顶，别被招牌挡住。','Neon Rooftops','The Night Shift','Dash across rooftops above the night traffic.'],
 ['水晶洞窟','地下矿脉','循着灯光找出地下通道。','Crystal Cavern','The Deep Vein','Follow the lamps through a cavern of mineral spires.'],
 ['云端修道院','钟声之路','穿过云层上的长桥与钟楼。','Sky Monastery','Above the Bells','Cross the cloud bridges between floating shrines.'],
 ['Jayden 的城堡','最后追击','带着一路练成的本领冲过最后一道城门。',"Jayden’s Citadel",'The Last Pursuit','Put everything together on the final run through Jayden’s fortress.']
];
extra.forEach(([z,zt,zd,e,et,ed],i)=>{zh.push([`第 ${i+7} 章 · ${z}`,zt,zd]);en.push([`CHAPTER ${i+7} · ${e.toUpperCase()}`,et,ed])});
const q=document.createElement('div');
q.className='run-chapter';q.hidden=true;q.setAttribute('aria-hidden','true');
const small=document.createElement('small'),title=document.createElement('strong'),desc=document.createElement('span');
q.append(small,title,desc); document.body.append(q);
export function showLocation(level,motion=true){
  hideLocation();
  const words=(document.documentElement.lang.startsWith('zh')?zh:en)[level-1];
  if(!words)return;
  [small,title,desc].forEach((item,i)=>item.textContent=words[i]);
  q.hidden=false;
  if(motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    q.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.65},{opacity:0}],{duration:3400,fill:'both'});
  else q.animate([{opacity:1},{opacity:1},{opacity:0,offset:1}],{duration:3150,easing:'steps(1,end)',fill:'both'});
}
export function hideLocation(){q.hidden=true;q.getAnimations().forEach(a=>a.cancel());}
