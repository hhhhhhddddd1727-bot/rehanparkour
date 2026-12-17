// A runner follows an 8 m ramp quadtree; no change to horizontal collision times.
// Tile centers d are multiples of 8; joints are at d-4, d+4. The inner turns
// stay planar and transitions back to the next biome always start level.
const sat=x=>Math.min(1,Math.max(0,x));
function crest(track,d){
  if(track.level!==1)return 0;
  // Two broken aqueduct spans, with a level 40 m turning landing.
  if(d<-28||d>436)return 0;
  const f=d<208?sat((d+28)/208):sat((d-236)/200);
  return (d<208?3.35:4.05)*Math.sin(Math.PI*f)**2;
}
export function roadHeight(track,d) {
  if(!track||track.level!==1||!Number.isFinite(d))return 0;
  const a=8*Math.floor((d+4)/8)-4;
  const f=(d-a)/8;
  return (1-f)*crest(track,a)+f*crest(track,a+8);
}

