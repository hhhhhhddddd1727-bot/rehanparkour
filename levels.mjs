/**
 * Jayden Chase — authored course scores & random-access, finite-window endless road.
 * Units: metres. Lane i has lateral position 2i metres. Y up, forward -Z.
 * Only one required action per row. Pickups are guidance, never prerequisites.
 */
export const LANES = Object.freeze([-1,0,1]);
export const RACE_LANES = Object.freeze([-2.5,-1.5,-.5,.5,1.5,2.5]);
const PITCH=192, R=3.8;
const SELECT={l:-1,c:0,r:1};
const ACTION={J:'low',D:'high',S:'slam',A:'armor',C:'charge',O:'roar',F:'final','|':'checkpoint'};
// Each score is intentional. lowercase lanes are openings; !x closes just x.
// J jump, D duck, S slam; O roar, C charge, A armor, F final; | checkpoint.
// > and < cut a corner. Each slash-array is one straight; gaps are in metres.
const SCORE = [
  ['Ancient Temple','远古神庙',32,[
    '!c J !l D |', '>', 'c J r D l J'
  ]],
  ['Bamboo Forest','竹林深处',32,[
    'J l !c D', '<', 'r O J c |', '>', 'D l J r C c'
  ]],
  ['Abandoned School','废弃校园',32,[
    '!r D l J c', '>', 'r D O C | J', '<', 'l c J D r S'
  ]],
  ['Underground Dungeon','地下牢笼',24,[
    'J c O S D', '<', 'r A J l D c |', '>', 'C r J S l D', '>', 'O S r c J'
  ]],
  ['Volcanic Ruins','熔岩遗迹',24,[
    'r J D A l S', '>', 'J c J O S l |', '<', 'r C D l S c J', '<', 'A J D r O S l J'
  ]],
  ["Jayden's Domain",'Jayden 的领域',24,[
    'F c S J r D O S', '<', 'l A J r D C c |', '>', 'F S l J c C C', '>', 'J r A D S', '<', 'F l D J r S c'
  ]],
  // Expansion: recognizable districts, scored as routes rather than random
  // copies. Paired turns always return to a forward heading without crossing
  // an earlier straight; no obstacle requires a simultaneous second action.
  ['Canal Market','运河集市',32,[
    'r J !l D c O r', '>', 'l J D r c |', '<', 'C r !l J l D r S', '>', 'l J !c D c A J'
  ]],
  ['Glass Conservatory','玻璃温室',24,[
    'J r D c J l', '<', 'D !l D r J O |', '>', 'c J c S l D l J', '<', 'A D !r J !c D J'
  ]],
  ['Snowbound Rail','雪封铁路',32,[
    'l r J D l O r J !c', '>', 'C D c r !l |', '<', 'r c l J c l D J S', '<', 'r !l r D J O c'
  ]],
  ['Clockwork Foundry','发条铸造厂',24,[
    'D !l J A c D S', '<', 'r J D r S C |', '>', 'D c J A D l C D', '>', 'S O l D J r D F', '<', 'r J S D l C D J'
  ]],
  ['Shipwreck Coast','沉船海岸',32,[
    'J J r S l D J !c', '>', 'J c O r S |', '<', 'l J S c D J l S', '>', 'D !r J l J S r', '<', 'A D J c S J'
  ]],
  ['Red Rock Canyon','赤岩峡谷',24,[
    'r l J r D !c S', '>', 'l C r !l J D |', '<', 'c D l C r J S c', '<', 'r !c D J S l J', '>', 'C c l D J r S'
  ]],
  ['Neon Rooftops','霓虹天台',24,[
    'J c J D r J O J', '<', 'r C l D J r |', '>', 'J l J !r C D r J', '>', 'F c S D J C l J', '<', 'D J r J l J S'
  ]],
  ['Crystal Cavern','水晶洞窟',24,[
    'D l J S !r D O', '>', 'r D A J c S |', '<', 'D l J r O S J D', '>', 'C J D l O S r D', '<', 'F J c S D J l'
  ]],
  ['Sky Monastery','云端修道院',24,[
    'l J S c D !l r J', '<', 'O J c D r S J |', '>', 'l D J S r C J !r', '<', 'F J D c S l D', '>', 'r C J D l J S c'
  ]],
  ["Jayden's Citadel",'Jayden 的城堡',24,[
    'F J c S D A r C J', '>', 'O J S l D r F |', '<', 'r C J S D c A J', '<', 'F l S J C r D J', '>', 'C S r J C D l F', '>', 'A J S c D C J F r J'
  ]]
];
function rng(n) {
  n=Math.imul(n ^ (n>>>16),0x7feb352d);
  n=Math.imul(n ^ (n>>>15),0x846ca68b);
  return ((n ^ (n>>>16))>>>0) / 4294967296;
}
function expand(rows,d,token,index,lane,level,seed,forcedPickup) {
  let lanes=LANES, type=ACTION[token] || 'block';
  const original=lane;
  if(type==='block') {
    if(token.startsWith('!')){
      lane=+SELECT[token[1]]===lane ? (lane===0 ? (index%2 ? 1 : -1) : 0) : lane;
      lanes=[SELECT[token[1]]];
    } else {
      lane=SELECT[token];
      lanes=LANES.filter(x=>x!==lane);
    }
  }
  if(type==='charge') lane=lane===0?1:0;
  const sub = (type==='low' || type==='high') ? (
    level===1 ? (type==='low'?'pillar':'lintel') :
    level===2 ? 'log' : level===3 ? (type==='low'?'desk':'shutter') :
    level===4 ? (type==='low'?'rock':'press') : level===5 ? (type==='low'?'break':'saw') :
    (type==='low'?'rift':'press')) : type==='block' && level===4 ? 'rock' : type;
  const rare = rng(seed ^ Math.imul(index+23,0x8da6b343))<0.115;
  rows.push({id:d*10,d,type,lanes:[...lanes],variant:sub,rare,guide:lane,hazard:(level===1||index%3!==2)?({block:"idol",low:"mimic",high:"lantern"})[type]:undefined});
  // A trail illustrates the safe line, including a visible jump arc underneath
  // which the floor stays readable. No collectible has gameplay collision cost.
  const pickup=forcedPickup || (index%11===1?'shield':index%11===5?'magnet':index%11===8?'boost':'');
  for(let i=0;i<5;i++){
    const delta=i*4-12;
    if(type==='checkpoint' && delta===0) continue;
    if(type==='charge' && delta===0) continue;
    const pLane=type==='charge' && delta<0 ? original : lane;
    const kind=(i===0 && pickup) || 'coin';
    let y=.9;
    if(type==='low'||type==='slam') y+=Math.max(0,1-(delta/8)**2)*1.15;
    if(type==='high' && Math.abs(delta)<=4) y=.48;
    rows.push({id:d*10+i+1,d:d+delta,type:kind,lanes:[pLane],y});
  }
  return lane;
}
function chart(score,index){
  const [en,zh,spacing,items]=score;
  const rows=[]; let d=0, j=0, lane=0;
  for(const section of items){
    if(section==='>'||section==='<'){
      rows.push({d,id:d*10,type:'turn',dir:section==='>'?1:-1,lanes:[...LANES]});
      continue;
    }
    d+=40;
    for(const token of section.split(' ')){
      lane=expand(rows,d,token,j++,lane,index+1,1031+index);
      d+=spacing;
    }
    d+=40-spacing;
  }
  rows.sort((a,b)=>a.d-b.d||a.id-b.id);
  const coins=rows.filter(r=>r.type==='coin').length;
  return {info:Object.freeze({name:en,en,zh,level:index+1,length:d,coins,count:j}),rows};
}
const charts=SCORE.map(chart);
export const LEVELS=Object.freeze(charts.map(c=>c.info));
const fwd=(x,z,yaw,s,u=0)=>({x:x-Math.sin(yaw)*s+Math.cos(yaw)*u,y:0,z:z-Math.cos(yaw)*s-Math.sin(yaw)*u,yaw});
function rounded(corner,yaw,dir,delta,u,radius=R) {
  // A quarter-circle joins the two perpendicular road sections. All three
  // lanes fit, since R > 2. The flat tiles use frame(), not this curved trace.
  const a=Math.PI/4*(1+delta/radius), newYaw=yaw-dir*a;
  const p=fwd(corner.x,corner.z,yaw,radius*(Math.sin(a)-1),dir*radius*(1-Math.cos(a)));
  return fwd(p.x,p.z,newYaw,0,u);
}
const precisionCourses={4:[[88,0,0,8]],5:[[112,-1,-1,8]],7:[[200,0,1,8]],8:[[360,0,-1,8]],10:[[112,0,1,10],[560,0,-1,10]],14:[[584,0,-1,10],[832,0,1,10]],16:[[704,0,1,10],[1224,0,-1,10]]};
function fixed(level,seed) {
  const {info,rows:source}=charts[level-1];
  const precision=(precisionCourses[level]??[]).map(([center,from,to,gap])=>({center,from,to,gap,start:center-4,end:center-4+gap,width:gap>8?1.56:2.1,dir:Math.sign(to-from)}));
  const rows=source.filter(r=>!precision.some(p=>r.d>=p.start-.25&&r.d<p.center+12)).map(r=>({...r,lanes:[...r.lanes]}));
  for(const p of precision){
    rows.push({id:p.start*10+8,d:p.start,type:"precision",precision:p,lanes:[p.from],dir:p.dir});
    rows.push({id:p.end*10+9,d:p.end,type:"precisionLand",precision:p,lanes:[p.to],dir:p.dir});
  }
  rows.sort((a,b)=>a.d-b.d||a.id-b.id);
  const ends=[{d:0,x:0,y:0,z:0,yaw:0}];
  const corners=[];
  for(const {d,dir} of rows.filter(r=>r.type==='turn')){
    const a=ends[ends.length-1], b=fwd(a.x,a.z,a.yaw,d-a.d);
    corners.push({...b,d,dir}); ends.push({...b,d,yaw:b.yaw-dir*Math.PI/2});
  }
  function frame(d,u=0) {
    let i=ends.length-1;
    while(i>0 && d<=ends[i].d) i--;
    const a=ends[i];
    return fwd(a.x,a.z,a.yaw,d-a.d,u);
  }
  function sample(d,u=0){
    for(const c of corners) if(Math.abs(d-c.d)<R) return rounded(c,c.yaw,c.dir,d-c.d,u);
    return frame(d,u);
  }
  return {level,seed,rows,precision,frame,sample,length:info.length,coins:rows.filter(r=>r.type==="coin").length,info,themeAt:()=>level,ensure(){}};
}
function endless(seed,race=false,raceRuleset=1) {
  const lanes=race?RACE_LANES:LANES;
  const radius=race?7.25:R;
  // Every 4 straights the course is back on x=0, 384 m farther north.
  // This monotone construction avoids route self-intersection and does not
  // require a turn history. Each 4-straight group independently flips left/right.
  const sign=g=>rng(Math.imul(g+1,0x3ba099d7)^seed)<.5?-1:1;
  const dir=k=>sign(Math.floor((k-1)/4))*[1,-1,-1,1][(k-1)%4];
  function frame(d,u=0) {
    if(d<=0) return fwd(0,0,0,d,u);
    const i=Math.ceil(d/PITCH)-1, m=i%4, g=(i-m)/4, s=sign(g);
    const yaw=m===1?-s*Math.PI/2:m===3?s*Math.PI/2:0;
    return fwd(m>=2?s*PITCH:0,-(2*g+Math.ceil(m/2))*PITCH,yaw,d-i*PITCH,u);
  }
  function sample(d,u=0){
    const i=Math.round(d/PITCH),delta=d-i*PITCH;
    if(i<1 || Math.abs(delta)>=radius) return frame(d,u);
    const c=frame(i*PITCH);
    return rounded(c,c.yaw,dir(i),delta,u,radius);
  }
  const themeAt=d=>1+Math.max(0,Math.floor(d/(2*PITCH)))%6;
  const rows=[];
  // Four easy/hardness pools. One instruction at each station; never stack
  // simultaneous duck/jump, no multi-lane blockade, no action inside a turn.
  const pools=['!c !l !r c l r J D J D','l r c J D !r !c S O C','l r c J D J D S A O C','l c r J D S J D C S A O F'].map(s=>s.split(' '));
  const difficultyAt=d=>Math.min(4,1+Math.floor(Math.max(0,d)/PITCH));
  const raceGates=[
    [24,66,87,108,150,171],
    [24,64,84,104,123,149,171],
    [23,58,76,95,113,138,156,175],
    [23,58,75,92,109,139,156,173]
  ];
  const racePatterns=[
    ['low high block low charge block','low block low slam block charge','low low slam high charge block'],
    ['low block high charge block low block','high low block slam block high charge','block high charge low block slam block'],
    ['block high block slam high charge block low','low charge high block low block slam block','high block slam block charge low block high'],
    ['low charge block slam high block low block','block high slam block charge low block high','high block low charge block slam high block']
  ].map(pool=>pool.map(pattern=>pattern.split(' ')));
  const hardPatterns=[
    ['low charge block slam high block','high block low block charge slam','low block slam charge high block'],
    ['low charge high block slam charge block','high block slam charge high low block','block high charge low block slam charge'],
    ['block high charge slam high charge block low','low charge high block slam high charge block','high block slam charge low block high charge'],
    ['low charge block slam high charge low block','block high charge slam block high charge low','high charge low block slam charge high block']
  ].map(pool=>pool.map(pattern=>pattern.split(' ')));
  function genRace(i,start,theme){
    const band=difficultyAt(start)-1, offsets=raceGates[band], patterns=raceRuleset===3?hardPatterns[band]:racePatterns[band];
    const chart=patterns[Math.floor(rng(seed^Math.imul(i+1,0x9e3779b9))*patterns.length)];
    // Keep the two optional item stations stable for the multiplayer server.
    for(const offset of [45,129]){
      const d=start+offset;
      rows.push({id:d*10,d,type:'raceGem',lanes:[...lanes],y:1.65});
    }
    for(let j=0;j<offsets.length;j++){
      const d=start+offsets[j],id=d*10,type=chart[j];
      const key=seed^Math.imul(i*8+j+1,0x8da6b343);
      const first=Math.floor(6*rng(key)), safe=first%3;
      // Narrow late gates to two opposite open lanes. Even a player on
      // either edge can reach an opening in at most two swaps.
      const hits=band>=2 ? lanes.filter((_,k)=>k%3!==safe)
        : Array.from({length:2+Number(band===1)},(_,k)=>lanes[(first+k)%6]);
      const hitLanes=type==='block'?hits:lanes;
      const guide=lanes.find(l=>!hitLanes.includes(l));
      rows.push({id,d,type,lanes:[...hitLanes],rare:type==='block'&&rng(key^0x56718041)<.12,
        guide,hazard:type==='block'?'idol':undefined,race:true,theme});
    }
  }
  function genClassicRace(i,start,theme){
    // One action per station. At the race speed cap, 21 metres still
    // lets even a full jump settle before another action is required.
    const offsets=[24,45,66,87,108,129,150,171];
    const patterns=[
      ['low','high','block','low','charge','block'],
      ['high','block','low','slam','block','charge'],
      ['block','low','slam','high','charge','block'],
      ['slam','high','block','charge','low','block']
    ];
    const chart=patterns[Math.floor(rng(seed^Math.imul(i+1,0x9e3779b9))*patterns.length)];
    let index=0;
    for(let j=0;j<offsets.length;j++){
      const d=start+offsets[j],id=d*10;
      if(j===1||j===5){rows.push({id,d,type:'raceGem',lanes:[...lanes],y:1.65});continue;}
      const type=i===0&&j===0?'low':chart[index];
      index++;
      const key=seed^Math.imul(i*8+j+1,0x8da6b343);
      const first=Math.floor(6*rng(key));
      const blocked=2+Number(i>=2&&rng(key^0x6af3c49e)<.5);
      const hitLanes=type==='block'?Array.from({length:blocked},(_,k)=>lanes[(first+k)%6]):lanes;
      const guide=lanes.find(l=>!hitLanes.includes(l));
      rows.push({id,d,type,lanes:[...hitLanes],rare:type==='block'&&rng(key^0x56718041)<.12,
        guide,hazard:type==='block'?'idol':undefined,race:true,theme});
    }
  }
  function gen(i){
    const start=i*PITCH, theme=themeAt(start);
    if(i>0)rows.push({id:start*10,d:start,type:'turn',dir:dir(i),lanes:[...lanes]});
    if(race){(raceRuleset>=2?genRace:genClassicRace)(i,start,theme);return;}
    const pool=pools[Math.min(3,Math.floor(i/3))];
    let lane=0;
    const offsets=(i<2?[40,72,104,136] : [40,64,96,128,152]);
    for(let j=0;j<offsets.length;j++){
      const key=i*11+j, r=rng(seed^Math.imul(1+key,0xcad356f));
      let token=pool[Math.floor(r*pool.length)];
      if (i%6===5 && j===0) token='F'; // Enhanced pursuit encounter
      if (i%8===3 && j===1) token='S';
      if (i>1 && i%3===0 && j===2) token='J';
      if (i%2===0 && j===0 && i>0) token='O'; // New district
      const first=rows.length;
      lane=expand(rows,start+offsets[j],token,key,lane,theme,seed);
      // Vary the pickup slot between stretches, without affecting passability.
      if(j===0 && i%2===1 && !rows.slice(first).some(x=>x.type!=='coin' && x.d===start+offsets[j]-12)){
        rows[first+1].type=['shield','magnet','boost'][Math.floor(rng(seed^i)*3)];
      }
    }
  }
  let lo=-1,hi=-1,prev=-Infinity;
  function ensure(d){
    if(!Number.isFinite(d))return;
    d=Math.max(0,d);
    const a=Math.max(0,Math.floor((d-56)/PITCH)), b=Math.floor((d+196)/PITCH);
    if(prev===d) return;
    // Restart/seek is O(1) in elapsed run length. In normal play, active
    // objects retain identity until 56m behind; never recreate consumed rows.
    if(d<prev-0.01 || hi<a-1 || lo>a) { rows.length=0;lo=a;hi=a-1; }
    let added=false;
    while(hi<b){gen(++hi);added=true;}
    if(added)rows.sort((a,b)=>a.d-b.d||a.id-b.id);
    let j=0;while(j<rows.length && rows[j].d<d-56)j++;
    if(j) rows.splice(0,j);
    lo=a;prev=d;
  }
  ensure(0);
  return {seed,level:0,rows,length:Infinity,coins:Infinity,frame,sample,themeAt,ensure,...(race?{race:true,lanes,roadWidth:12.6,...(raceRuleset>=2?{difficultyAt}:null)}:null)};
}
export function createTrack(level=1,seed=1,{race=false,raceRuleset=1}={}){
  if(!Number.isInteger(level)||level<0||level>LEVELS.length)throw RangeError('Level must be 0…6');
  return level===0?endless(seed>>>0,race===true,raceRuleset):fixed(level,seed>>>0);
}
