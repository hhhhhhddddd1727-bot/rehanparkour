// Local tile +Z points backward; each road tile is exactly 8 m long.
export function precisionDecks(p,d) {
  if(d===p.center-8)return [{x:0,width:8,lo:-4,hi:4,role:'launch'}];
  if(d!==p.center+8)return [];
  const hi=4-(p.gap-8), lo=p.gap===8?.60:-4;
  const landing={x:2*p.to,width:p.width,lo,hi,role:'landing'};
  return lo===-4?[landing]:[landing,{x:0,width:8,lo:-4,hi:lo,role:'runoff'}];
}

// Use exactly the geometry rendered by the road, including the landing edge.
export function precisionSurface(track,d,x) {
  if(!track?.precision?.length||!Number.isFinite(d))return 'road';
  for(const p of track.precision){
    if(d<p.center-12||d>=p.center+12)continue;
    const tile=8*Math.floor((d+4)/8), z=tile-d;
    return precisionDecks(p,tile).find(deck=>z>=deck.lo&&z<=deck.hi&&Math.abs(x-deck.x)<=deck.width/2)?.role??null;
  }
  return 'road';
}

export const hasPrecisionDeck=(track,d,x)=>precisionSurface(track,d,x)!==null;
