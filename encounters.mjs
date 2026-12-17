// A shuffled bag keeps long runs varied. A separate seed leaves the course intact.
function shuffle(seed){
  const bag=['gold','gems','chase','magnet','guard'];
  for(let i=bag.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1));
    [bag[i],bag[j]]=[bag[j],bag[i]];
  }
  return bag;
}
export function resetEncounters(s,save){
  s.encounter=null;
  s.deck=save?.deck.slice()??[];
  s.round=save?.round??0;
  s.nextEvent=save?Math.max(save.nextEvent,s.distance+22):48+s.seed%12;
  s.lastKind=save?.lastKind;
}
export function checkpointEvents(s){
  return {deck:s.deck.slice(),round:s.round,nextEvent:s.nextEvent,lastKind:s.lastKind};
}
function start(s){
  if(!s.deck.length){
    s.deck=shuffle(s.seed^Math.imul(++s.round,0x9e3779b9));
    if(s.deck.at(-1)===s.lastKind)s.deck.unshift(s.deck.pop());
  }
  const kind=s.lastKind=s.deck.pop();
  const end=Math.min(s.distance+62,s.length);
  const e=s.encounter={kind,end,hits:s.hits,gems:[]};
  s.nextEvent=s.distance+94+((s.seed>>>s.deck.length)+s.round*7)%15;
  if(kind==='magnet')s.magnet=8;
  if(kind==='guard')s.shield=8;
  if(kind==='gems'){
    // Offer optional jumps away from mandatory turns, crouches and lane changes.
    for(let d=s.distance+14;d<end-2;d+=2){
      if(s.track.rows.some(r=>['turn','high','block','charge','slam','low'].includes(r.type)&&Math.abs(r.d-d)<9))continue;
      e.gems.push({d,lanes:[-1,0,1]});
      d+=16;
    }
  }
  s._emit('encounter',{kind});
}
export function updateEncounters(s){
  if(!s.encounter&&s.distance>=s.nextEvent&&s.length-s.distance>=40)start(s);
  const e=s.encounter;
  if(!e)return;
  for(const gem of e.gems){
    if(gem.done||s.distance<gem.d)continue;
    gem.done=true;
    if(s.jumpHeight>.68){
      s._bonus+=150;s.glint=.24;
      s._emit('reward',{points:150});
    }
  }
  if(s.distance<e.end)return;
  const points=e.kind==='chase'&&s.hits===e.hits?300:e.kind==='guard'&&!e.broken&&s.shield>0?200:0;
  if(points){s._bonus+=points;s._emit('reward',{points})}
  s.encounter=null;
}
