// Deterministic, movement-only finale. The renderer never decides a hit.
export const CITADEL_LEVEL=16,CITADEL_RUNOUT=19,DUEL_HP=6,RUNNER_HP=4;
const patterns=[['slam','charge'],['sweep','charge'],['volley','sweep']];
const timing=[{slam:1.46,charge:1.57},{charge:1.39,sweep:1.34},{sweep:1.20,volley:1.29}];
export function beginDuel(){
  return {hp:DUEL_HP,player:RUNNER_HP,phase:1,phaseTurn:0,count:0,kind:'',state:'arrival',
    left:2.45,duration:2.45,target:0,seal:null,flash:0,impact:0,follow:false};
}
const state=(b,tag,s)=>{b.state=tag;b.left=b.duration=s};
function attack(b,lane){
  const deck=patterns[b.phase-1];
  b.kind=deck[b.phaseTurn%deck.length];b.count++;b.target=lane;b.follow=false;b.seal=null;
  state(b,'windup',timing[b.phase-1][b.kind]);
}
export function tickDuel(b,dt,{lane,x,y,sliding}){
  b.flash=Math.max(0,b.flash-dt);b.impact=Math.max(0,b.impact-dt);
  b.left=Math.max(0,b.left-dt);
  // A seal must be reached, not just selected, and the runner must be grounded.
  if(b.state==='seal'&&b.left>0&&Math.abs(x-2*b.seal)<=.50&&y<=.045){
    b.hp--;b.phaseTurn++;b.flash=.51;
    state(b,b.hp?'burst':'victory',b.hp?.80:1.70);
    return 'seal-hit';
  }
  if(b.left>1e-9)return '';
  if(b.state==='windup'){
    b.impact=.60;
    const safe=b.kind==='slam'||b.kind==='volley'?y>=.52:
      b.kind==='sweep'?sliding:Math.abs(x-2*b.target)>1.04;
    if(!safe){
      b.player--;b.flash=.28;state(b,b.player?'hurt':'defeat',b.player?.85:1.08);
      return b.player?'hurt':'defeat';
    }
    if(b.kind==='volley'&&!b.follow){
      b.follow=true;state(b,'windup',.99);return 'echo';
    }
    // Always visibly out of the player's current lane.
    b.seal=lane===0?(b.phaseTurn===0?-1:1):-lane;
    state(b,'seal',b.phase===3?1.85:2.15);return 'seal-open';
  }
  if(b.state==='defeat'||b.state==='victory')return b.state==='victory'?'won':'lost';
  if(b.state==='burst'&&b.hp%2===0){
    b.phase++;b.phaseTurn=0;b.seal=null;
    state(b,'rally',1.45);return 'phase';
  }
  if(b.state==='seal'){b.seal=null;state(b,'rest',.55);return 'missed'}
  attack(b,lane);return 'warn';
}
